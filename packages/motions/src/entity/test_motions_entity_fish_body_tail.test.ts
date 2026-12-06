import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { AutoMovieMotionFish } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * Stage fish and eel strokes with the authored envelope and a fixed head.
 *
 * Scenarios:
 * 1. Five envelopes progressively confine the stroke to the tail. The
 *    leading points move in XZ and the final link still turns in a tail stroke.
 * 2. The envelope is read at preparation, and shuffled reads replay the pose
 *    to within 1e-6 metres and quaternion dot-product error.
 * 3. A nonzero head amplitude is refused on the amplitude axis.
 */
export function test_motions_entity_fish_body_tail(): void {
  const props: Omit<AutoMovieMotionFish.IBodyTail, "amplitude"> = {
    links: [0.125, 0.125, 0.25, 0.25, 0.25],
    wavelength: 1,
    frequency: 2,
    phase: 0.5625,
  };
  const rows: readonly (readonly [string, number])[] = [
    ["anguilliform", 0.125],
    ["subcarangiform", 0.25],
    ["carangiform", 0.5],
    ["thunniform", 0.75],
    ["ostraciiform", 1],
  ];
  const expectedStations: readonly number[] = [0, 0.125, 0.25, 0.5, 0.75, 1];
  for (const [mode, firstMovingStation] of rows) {
    const stations: number[] = [];
    const result: ReturnType<typeof AutoMovieMotionFish.bodyTail> =
      AutoMovieMotionFish.bodyTail({
        ...props,
        amplitude: (distance: number): number => {
          stations.push(distance);
          return distance >= firstMovingStation ? 0.06 : 0;
        },
      });
    if (!result.success) throw new Error(result.fix);

    const plan: typeof result.value = result.value;
    const entry: IAutoMovieRigidTransform[] = plan.at(0);
    const opposite: IAutoMovieRigidTransform[] = plan.at(0.25);
    TestValidator.equals(`${mode} frame count`, entry.length, 5);
    TestValidator.predicate(
      `${mode} head stays at the origin`,
      vclose(entry[0]!.position, { x: 0, y: 0, z: 0 }) &&
        vclose(opposite[0]!.position, { x: 0, y: 0, z: 0 }),
    );
    for (const [index, frame] of entry.entries()) {
      const distance: number = expectedStations[index]!;
      const other: IAutoMovieRigidTransform = opposite[index]!;
      TestValidator.predicate(
        `${mode} station ${index} uses the lateral envelope`,
        nclose(frame.position.y, 0) &&
          nclose(frame.position.z, -distance) &&
          (distance < firstMovingStation
            ? nclose(frame.position.x, 0) && nclose(other.position.x, 0)
            : frame.position.x * other.position.x < 0),
      );
    }
    TestValidator.predicate(
      `${mode} the last link swings`,
      !qclose(entry[4]!.rotation, opposite[4]!.rotation),
    );
    plan.at(0.125);
    const replay: IAutoMovieRigidTransform[] = plan.at(0);
    TestValidator.predicate(
      `${mode} entry replays with no more envelope reads`,
      stations.length === expectedStations.length &&
        stations.every((s, i): boolean => nclose(s, expectedStations[i]!)) &&
        replay.every(
          (frame, i): boolean =>
            vclose(frame.position, entry[i]!.position) &&
            qclose(frame.rotation, entry[i]!.rotation),
        ),
    );
  }

  const refused: ReturnType<typeof AutoMovieMotionFish.bodyTail> =
    AutoMovieMotionFish.bodyTail({ ...props, amplitude: (): number => 0.001 });
  TestValidator.predicate(
    "the authored envelope must start with a stationary head",
    !refused.success &&
      refused.type === "amplitude" &&
      refused.axis === "amplitude",
  );
}
