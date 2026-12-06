import { AutoMovieEngineGroundImprint } from "@automovie/engine";
import type { IAutoMovieMotionGround } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { wheelTrackSection } from "../../../../tooling/test-runner/src/support/engine/space/wheelTrackSection";

/**
 * A wheel track prepared from fixed sections persists after the wheel leaves.
 *
 * Scenarios:
 * 1. Read a narrow rut on graded ground as its two sections appear in order.
 * 2. Read active sink on either side of the section handoff and after release.
 * 3. Replay the same loads on rigid ground with no track or sink.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the order of the two wheel sections, the active sink during their handoff, the retained track and the rigid ground case.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares authored wheel contacts through the public imprint operation and observes the timeline of prints, the sampled ground and the active sink.
 * @evidence contracts/development/testing.md#independent-expectations Each section covers one square metre. The first load reaches the 0.06 m cap, the second sinks by 0.04 m, and the second section's outer cell interpolates halfway back to grade at 0.125 m.
 */
export function test_engine_space_ground_imprint_wheel_track(): void {
  const ground: IAutoMovieMotionGround = {
    height: (x: number): number => 3 + x / 10,
  };
  const material: AutoMovieEngineGroundImprint.IMaterial = {
    compliance: 0.0001,
    compression: 1,
    depth: 0.06,
    repose: 45,
    spacing: 0.25,
  };
  const contacts: readonly AutoMovieEngineGroundImprint.IContact[] = [
    wheelTrackSection(0.5, 1, 0, 800),
    wheelTrackSection(1, 1.5, 2, 400),
  ];
  const prepared = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts,
  });
  if (!prepared.success) throw new Error(prepared.fix);
  const { at, prints, sunk }: AutoMovieEngineGroundImprint.IPrepared = prepared.value;
  TestValidator.equals(
    "section onset clocks",
    prints.map(
      (print: AutoMovieEngineGroundImprint.IPrint): number => print.time,
    ),
    [0.5, 1],
  );
  TestValidator.predicate("only the first section has pressed at 0.75 s", () =>
    nclose(at(0.75).height(1, 0), 3.04, 1e-12) &&
    nclose(at(0.75).height(3, 0), 3.3, 1e-12),
  );
  const released: IAutoMovieMotionGround = at(1.5);
  TestValidator.predicate("the two sections retain their depths and width", () =>
    nclose(released.height(1, 0), 3.04, 1e-12) &&
    nclose(released.height(3, 0), 3.26, 1e-12) &&
    nclose(released.height(3, 0.125), 3.28, 1e-12) &&
    nclose(released.height(3, 0.25), 3.3, 1e-12) &&
    nclose(released.height(3, 0.5), 3.3, 1e-12),
  );
  TestValidator.predicate("shared boundary keeps its original height", () =>
    nclose(released.height(2, 0), 3.2, 1e-12),
  );
  const first: (t: number) => number = sunk(0);
  const second: (t: number) => number = sunk(1);
  TestValidator.predicate("sinking follows the half-open sections", () =>
    nclose(first(0.5), 0.06, 1e-12) &&
    first(1) === 0 &&
    nclose(second(1), 0.04, 1e-12) &&
    second(1.5) === 0,
  );

  const rigid = AutoMovieEngineGroundImprint.prepare({
    ground,
    material: { ...material, compliance: 0 },
    contacts,
  });
  if (!rigid.success) throw new Error(rigid.fix);
  TestValidator.predicate("rigid ground keeps the original support", () =>
    rigid.value.at(1) === ground &&
    rigid.value.prints.length === 0 &&
    rigid.value.sunk(1)(1) === 0,
  );
}
