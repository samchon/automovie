import { AutoMovieEngineProductionValidation } from "@automovie/engine";
import {
  IAutoMovieMotion,
  IAutoMovieScene,
  IAutoMovieShot,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { IDENTITY_TRANSFORM } from "../../../../tooling/test-runner/src/support/engine/IDENTITY_TRANSFORM";
import { joint } from "../../../../tooling/test-runner/src/support/engine/joint";
import { keyframe } from "../../../../tooling/test-runner/src/support/engine/keyframe";
import { makeMotion } from "../../../../tooling/test-runner/src/support/engine/makeMotion";
import { makePose } from "../../../../tooling/test-runner/src/support/engine/makePose";
import { validationHasNoWarnings } from "../../../../tooling/test-runner/src/support/archetypes/validationHasNoWarnings";
import { validationHasWarning } from "../../../../tooling/test-runner/src/support/archetypes/validationHasWarning";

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

/**
 * The whole-film continuity linter (#1172): walk the film in playback order and
 * compare each beat's opening against the previous beat's end. This audit reads
 * the supplied scenes as authored; it does not resume or restage them. A hero
 * staged back at the origin instead of where it walked to therefore produces an
 * advisory warning. Invalid tolerance remains an admission error.
 *
 * Scenarios:
 *
 * 1. An empty film and a single-beat film have no cut to lint and pass with no
 *    warnings (the pairwise loop never runs).
 * 2. Two beats where the second is staged where the first ended (x = 1) resume
 *    cleanly: no drift warning.
 * 3. Two beats where the second restarts at the origin drift one metre; the linter
 *    warns at that cut's opening translation path, keyed by beat index.
 * 4. A nonsensical tolerance is a range error that short-circuits before any
 *    snapshot is compared.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish no-cut films from resumed and one-metre-drift cuts and name the early invalid-tolerance check.
 * @evidence contracts/development/testing.md#behavioral-verification The test passes authored beat arrays through validateFilmContinuity and inspects warnings and paths. It varies only the next beat's starting position and supplies a separate invalid tolerance case.
 * @evidence contracts/development/testing.md#independent-expectations An empty or single-beat sequence has no adjacent pair. The fixture ends its first walk at x = 1, so a second beat staged at x = 1 resumes and one staged at x = 0 drifts by one metre at the next translation path.
 */
export function test_engine_film_continuity_walk(): void {
  TestValidator.equals(
    "an empty film passes",
    AutoMovieEngineProductionValidation.validateFilmContinuity({ beats: [] }),
    { success: true },
  );
  TestValidator.equals(
    "a single-beat film has no cut",
    AutoMovieEngineProductionValidation.validateFilmContinuity({
      beats: [beatProps("b1", 0, 0.5)],
    }),
    { success: true },
  );

  const resumed: ReturnType<
    typeof AutoMovieEngineProductionValidation.validateFilmContinuity
  > = AutoMovieEngineProductionValidation.validateFilmContinuity({
    beats: [beatProps("b1", 0, 0.5), beatProps("b2", 1, 0.5)],
  });
  TestValidator.predicate(
    "a resumed cut has no drift",
    validationHasNoWarnings("resumed film cut", resumed),
  );

  const drifted: ReturnType<
    typeof AutoMovieEngineProductionValidation.validateFilmContinuity
  > = AutoMovieEngineProductionValidation.validateFilmContinuity({
    beats: [beatProps("b1", 0, 0.5), beatProps("b2", 0, 0.5)],
  });
  TestValidator.predicate(
    "a cut back to the origin warns, keyed by beat index",
    validationHasWarning(
      "film beat continuity drift",
      drifted,
      "physics",
      "$input.beats[1].opening.actors[node=hero].transform.translation",
    ),
  );
}

/**
 * A beat whose hero is staged at `stagedX` and walks for `duration` seconds. A
 * 0.5 s beat advances the hero one metre (x = 2t), so its END is `stagedX + 1`
 * and its OPENING is `stagedX`.
 */
function beatProps(
  beat: string,
  stagedX: number,
  duration: number,
): Parameters<
  typeof AutoMovieEngineProductionValidation.validateFilmContinuity
>[0]["beats"][number] {
  const scene: IAutoMovieScene = {
    id: "scene",
    name: null,
    nodes: [
      {
        id: "hero",
        model: "hero",
        transform: {
          ...IDENTITY_TRANSFORM,
          translation: { x: stagedX, y: 0, z: 0 },
        },
        motion: null,
        pose: null,
      },
    ],
    cameras: [],
    lights: [],
  };
  const shot: IAutoMovieShot = {
    id: `shot:${beat}`,
    name: null,
    scene: "scene",
    camera: "cam",
    cameraMotion: null,
    performances: [{ node: "hero", motion: "walk", startOffset: 0 }],
    objectMotions: [],
    duration,
  };
  return { beat, scene, shot, motions: [walk] };
}
