import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionSnake } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Stage a planar serpentine action with a fixed head.
 *
 * Scenarios:
 * 1. Three links undulate to opposite sides of the heading within the XZ plane.
 * 2. Out-of-order reads replay the entry shape with no further phase reads.
 * 3. The winding boundary admits a straight snake and refuses a negative angle.
 */
export function test_motions_entity_snake_serpentine(): void {
  let phaseReads: number = 0;
  const props: AutoMovieMotionSnake.ISerpentine = {
    links: [0.15, 0.15, 0.15],
    wavelength: 0.9,
    frequency: 2,
    winding: 32,
    get phase(): number {
      ++phaseReads;
      return 0.625;
    },
  };
  const result: ReturnType<typeof AutoMovieMotionSnake.serpentine> =
    AutoMovieMotionSnake.serpentine(props);
  if (!result.success) throw new Error(result.fix);

  const preparedReads: number = phaseReads;
  const entry: IAutoMovieRigidTransform[] = result.value.at(0);
  const opposite: IAutoMovieRigidTransform[] = result.value.at(0.25);
  for (const frames of [entry, opposite, result.value.at(0.125)]) {
    TestValidator.equals("one frame per link", frames.length, 3);
    TestValidator.predicate(
      "head at the origin and all links in the ground plane",
      vclose(frames[0]!.position, { x: 0, y: 0, z: 0 }) &&
        frames.every(({ position }): boolean => nclose(position.y, 0)),
    );
  }
  TestValidator.predicate(
    "the second link changes sides after half a cycle",
    entry[1]!.position.x > 0 && opposite[1]!.position.x < 0,
  );
  const replay: IAutoMovieRigidTransform[] = result.value.at(0);
  TestValidator.predicate(
    "the entry shape replays after shuffled samples",
    replay.every(
      (frame: IAutoMovieRigidTransform, i: number): boolean =>
        vclose(frame.position, entry[i]!.position) &&
        qclose(frame.rotation, entry[i]!.rotation),
    ),
  );
  TestValidator.predicate(
    "only preparation reads the authored phase",
    preparedReads > 0 && phaseReads === preparedReads,
  );

  const flat: ReturnType<typeof AutoMovieMotionSnake.serpentine> =
    AutoMovieMotionSnake.serpentine({ ...props, winding: 0 });
  TestValidator.predicate(
    "zero winding places the tail straight behind the head",
    flat.success &&
      vclose(flat.value.at(0.125)[2]!.position, { x: 0, y: 0, z: -0.3 }),
  );
  const refused: ReturnType<typeof AutoMovieMotionSnake.serpentine> =
    AutoMovieMotionSnake.serpentine({ ...props, winding: -0.001 });
  TestValidator.predicate(
    "negative winding reports the feasible angle range",
    !refused.success &&
      refused.type === "amplitude" &&
      refused.axis === "winding" &&
      refused.value === -0.001 &&
      refused.feasible?.type === "range" &&
      refused.feasible.minimum === 0 &&
      refused.feasible.maximum === 180,
  );
}
