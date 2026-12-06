import { AutoMovieEngineGroundImprint } from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { wheelTrackSection } from "../../../../tooling/test-runner/src/support/engine/space/wheelTrackSection";

/**
 * Adjacent wheel sections can extend on either side of earlier presses.
 *
 * Scenarios:
 * 1. Admit 128 touching sections and read the last section at its onset.
 * 2. Reject the first section that overlaps an earlier section's interior.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the 128 accepted sections, the last section's onset, and the overlapping section refused at the end of the track.
 * @evidence contracts/development/testing.md#behavioral-verification The public imprint preparation reads each staged wheel contact on its authored clock and returns history or the first refusal.
 * @evidence contracts/development/testing.md#independent-expectations Each section covers one square metre, so 400 N lowers its centre by 0.04 m on the supplied material. Shared edges remain at base height and the returning section overlaps the first.
 */
export function test_engine_space_ground_imprint_wheel_track_extent(): void {
  const ground: IAutoMovieMotionGround = { height: (): number => 3 };
  const material: AutoMovieEngineGroundImprint.IMaterial = {
    compliance: 0.0001,
    compression: 1,
    depth: 0.06,
    repose: 45,
    spacing: 0.25,
  };
  const reads: number[] = [];
  const contacts: AutoMovieEngineGroundImprint.IContact[] = Array.from(
    { length: 128 },
    (_: unknown, index: number): AutoMovieEngineGroundImprint.IContact => {
      const start: number = index + 1;
      const x: number = index % 2 === 0 ? index : -index - 1;
      const contact: AutoMovieEngineGroundImprint.IContact = wheelTrackSection(
        start,
        start + 1,
        x,
        400,
      );
      return {
        ...contact,
        outline: (t: number): readonly IAutoMovieVector3[] => {
          reads.push(t);
          return contact.outline(t);
        },
      };
    },
  );
  const prepared = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts,
  });
  if (!prepared.success) throw new Error(prepared.fix);
  const { at, prints }: AutoMovieEngineGroundImprint.IPrepared = prepared.value;
  TestValidator.equals(
    "each outline is read once at contact start",
    reads,
    contacts.map(
      ({ start }: AutoMovieEngineGroundImprint.IContact): number => start,
    ),
  );
  TestValidator.predicate(
    "the last section only lowers its interior at onset",
    () =>
      prints.length === 128 &&
      at(127).height(-127, 0) === 3 &&
      nclose(at(128).height(-127, 0), 2.96, 1e-12) &&
      at(128).height(-126, 0) === 3,
  );

  const conflict = AutoMovieEngineGroundImprint.prepare({
    ground,
    material,
    contacts: [...contacts, wheelTrackSection(129, 130, 1, 400)],
  });
  TestValidator.predicate(
    "returning across the first interior is refused",
    () => !conflict.success && conflict.axis === "contacts[128].outline",
  );
}
