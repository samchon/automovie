import { AutoMovieEngineBeat } from "@automovie/engine";
import type {
  IAutoMovieBeatEndActorState,
  IAutoMovieMotion,
  IAutoMovieResolveBeatProps,
  IAutoMovieSceneNode,
  IAutoMovieTrack,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { IDENTITY_TRANSFORM } from "../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { keyframe } from "../../../../tooling/test-runner/src/support/engine/keyframe";
import { makeMotion } from "../../../../tooling/test-runner/src/support/engine/makeMotion";
import { makePose } from "../../../../tooling/test-runner/src/support/engine/makePose";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `resolveBeatSnapshot` admits unique motions and preserves the individual
 * velocity windows of actors driven by one object clip.
 *
 * Scenarios:
 *
 * 1. Two distinct motions resolve in an empty studio at the beat's start.
 * 2. A third motion repeating the id "first" is refused naming `motion "first" is
 *    duplicated`, the repeat's location `props.motions[2].id` and the first at
 *    `props.motions[0].id`.
 * 3. At one second, two baked props use the full trailing window. A third
 *    begins its performance after the translation changes speed and uses the
 *    shorter window. All three keep their baked shot-clock transforms.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify unique and duplicate motion IDs, and the full and shortened baked velocity windows.
 * @evidence contracts/development/testing.md#behavioral-verification The test calls resolveBeatSnapshot with distinct and duplicate IDs, then reads three independently driven props at one instant and inspects their world transforms, velocities and local clocks.
 * @evidence contracts/development/testing.md#independent-expectations A duplicate first at index two conflicts with index zero. The first two props move one eighth and one quarter metre over the trailing 1/24 second, producing 3 and 6 m/s. The late prop reads only the moving half of its final segment, with slope 12 m/s.
 */
export function test_engine_film_beat_snapshot(): void {
  const first: IAutoMovieMotion = {
    ...makeMotion([keyframe(0, makePose([]))], 1),
    id: "first",
  };
  const second: IAutoMovieMotion = { ...first, id: "second" };
  const props: IAutoMovieResolveBeatProps = {
    beat: "cut",
    scene: { id: "studio", name: null, nodes: [], cameras: [], lights: [] },
    shot: {
      id: "shot",
      name: null,
      scene: "studio",
      camera: "camera",
      cameraMotion: null,
      performances: [],
      objectMotions: [],
      duration: 1,
    },
    motions: [first, second],
  };
  AutoMovieEngineBeat.resolveBeatSnapshot(props, 0);
  TestValidator.predicate(
    "duplicate",
    throwsError(
      () =>
        AutoMovieEngineBeat.resolveBeatSnapshot(
          { ...props, motions: [first, second, { ...first, duration: 2 }] },
          0,
        ),
      [
        'motion "first" is duplicated',
        "props.motions[2].id",
        "props.motions[0].id",
      ],
    ),
  );

  const nodes: IAutoMovieSceneNode[] = ["left", "right", "late"].map(
    (id: string): IAutoMovieSceneNode => ({
      id,
      model: "prop",
      transform: IDENTITY_TRANSFORM,
      motion: null,
      pose: null,
    }),
  );
  const tracks: IAutoMovieTrack[] = nodes.flatMap(
    ({ id }: IAutoMovieSceneNode, index: number): IAutoMovieTrack[] => [
      {
        channel: { kind: "node", node: id, path: "translation" },
        times: [0, 31 / 32, 1],
        values: [0, 0, 0, 0, 0, 0, (index + 1) / 8, 0, 0],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: id, path: "rotation" },
        times: [0],
        values: [0, 0, 0, 1],
        interpolation: "step",
      },
    ],
  );
  const actors: IAutoMovieBeatEndActorState[] =
    AutoMovieEngineBeat.resolveBeatSnapshot(
      {
        ...props,
        scene: { ...props.scene, nodes },
        shot: {
          ...props.shot,
          performances: [{ node: "late", motion: null, startOffset: 63 / 64 }],
          objectMotions: [
            { id: "props", name: null, duration: 1, loop: "none", tracks },
          ],
        },
      },
      1,
    ).actors;
  const positions: readonly number[] = [1 / 8, 1 / 4, 3 / 8];
  const velocities: readonly number[] = [3, 6, 12];
  actors.forEach((actor: IAutoMovieBeatEndActorState, index: number): void => {
    TestValidator.predicate(
      `${actor.node} baked transform uses the shot instant`,
      vclose(actor.transform.translation, { x: positions[index]!, y: 0, z: 0 }),
    );
    TestValidator.predicate(
      `${actor.node} velocity uses its own trailing window`,
      actor.rootVelocity !== null &&
        vclose(actor.rootVelocity, { x: velocities[index]!, y: 0, z: 0 }),
    );
  });
  TestValidator.predicate(
    "the late performance has its own local clock",
    nclose(actors[2]!.time, 1 / 64),
  );
}
