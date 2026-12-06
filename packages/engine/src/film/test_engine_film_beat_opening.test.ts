import { AutoMovieEngineBeat } from "@automovie/engine";
import {
  IAutoMovieMotion,
  IAutoMovieScene,
  IAutoMovieShot,
  type IAutoMovieBeatEndActorState,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { IDENTITY_TRANSFORM } from "../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { joint } from "../../../../tooling/test-runner/src/support/engine/joint";
import { keyframe } from "../../../../tooling/test-runner/src/support/engine/keyframe";
import { makeMotion } from "../../../../tooling/test-runner/src/support/engine/makeMotion";
import { makePose } from "../../../../tooling/test-runner/src/support/engine/makePose";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/** A looping travel clip whose root advances x = 2t over a 1 s cycle. */
const walk: IAutoMovieMotion = {
  ...makeMotion(
    [
      keyframe(
        0,
        makePose([joint("leftLowerLeg", { flexion: 0 })], {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        }),
      ),
      keyframe(
        1,
        makePose([joint("leftLowerLeg", { flexion: 40 })], {
          translation: { x: 2, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        }),
      ),
    ],
    1,
    "repeat",
  ),
  id: "walk",
};

const scene: IAutoMovieScene = {
  id: "scene",
  name: null,
  nodes: [
    {
      id: "hero",
      model: "hero",
      transform: IDENTITY_TRANSFORM,
      motion: null,
      pose: null,
    },
  ],
  cameras: [],
  lights: [],
};

const shot: IAutoMovieShot = {
  id: "shot:beat-1",
  name: null,
  scene: "scene",
  camera: "cam",
  cameraMotion: null,
  performances: [{ node: "hero", motion: "walk", startOffset: 0 }],
  objectMotions: [],
  duration: 0.5,
};

/**
 * `resolveBeatOpening` is the mirror of `resolveBeatEnd` at the shot's opening
 * instant (t = 0): where an actor stands and faces before any motion plays. The
 * continuity linter compares it against the previous beat's end-state, so it
 * must sample the clip at its start, not its end.
 *
 * Scenarios:
 *
 * 1. A hero performing the x = 2t walk from the staged origin opens at x = 0 (the
 *    clip's first frame) with gait phase 0, the walk clip named, and local time
 *    0.
 * 2. The same beat's end (duration 0.5) sits at x = 1.0, distinguishing the
 *    opening instant from the closing state.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the starting versus ending sample of the same walk, including the opening clock, clip and gait phase.
 * @evidence contracts/development/testing.md#behavioral-verification The test resolves the opening and ending through the public beat owners and observes position, local time, motion identity and phase in the returned actor records.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's displacement is x = 2t from the staged origin. The opening at local time zero stays at x = 0 and the half-second ending reaches x = 1, so exchanging those instants fails.
 */
export function test_engine_film_beat_opening(): void {
  const opening: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatOpening(
    {
      beat: "beat-1",
      scene,
      shot,
      motions: [walk],
    },
  ).actors[0]!;
  TestValidator.predicate(
    "opening sits at the clip start (x = 0)",
    vclose(opening.transform.translation, { x: 0, y: 0, z: 0 }),
  );
  TestValidator.predicate(
    "opening gait phase is 0",
    nclose(opening.gaitPhase!, 0),
  );
  TestValidator.equals("opening names the walk clip", opening.motion, "walk");
  TestValidator.predicate("opening local time is 0", nclose(opening.time, 0));

  const end: IAutoMovieBeatEndActorState = AutoMovieEngineBeat.resolveBeatEnd({
    beat: "beat-1",
    scene,
    shot,
    motions: [walk],
  }).actors[0]!;
  TestValidator.predicate(
    "the beat end has advanced to x = 1.0, so opening != end",
    vclose(end.transform.translation, { x: 1, y: 0, z: 0 }),
  );
}
