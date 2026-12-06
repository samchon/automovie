import type {
  IAutoMovieGrammarCameraObservation,
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureGrammarShotSize } from "./measureGrammarShotSize";

/** A 90° square camera at the origin looking down -z, so halfY = 1. */
const CAMERA: IAutoMovieGrammarCameraObservation = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  fovY: 90,
  aspect: 1,
};

/** A shot whose primary subject stands `depth` metres ahead at both ends. */
function shot(
  depth: number,
  height: number,
  radius: number,
): IAutoMovieNormalizedGrammarShot {
  const subject: IAutoMovieGrammarSubjectObservation = {
    id: "a",
    start: { x: 0, y: 0, z: -depth },
    end: { x: 0, y: 0, z: -depth },
    height,
    radius,
    eyeline: null,
  };
  return {
    id: "s",
    duration: 1,
    camera: { start: CAMERA, end: CAMERA },
    subjects: [subject],
    subjectById: new Map([["a", subject]]),
    primarySubject: "a",
    declaredShotSize: null,
    actionAxis: null,
    styleIntent: [],
  };
}

// With halfY = 1 and aspect 1, a subject of height h and radius r at depth d
// occupies max(h / (2d), r / d) of the frame; the framing whose height
// fraction is 1 / occupancy is the exact nearest.
describe("measureGrammarShotSize", (): void => {
  for (const [framing, depth, height, radius] of [
    ["wide", 4, 2, 0.5],
    ["full", 1.15, 2, 0.1],
    ["medium", 0.62, 2, 0.1],
    ["close", 0.28, 2, 0.1],
    // The radius decides when r / d exceeds h / (2d): r / d = 0.25.
    ["wide", 4, 0.2, 1],
  ] as const)
    test(`a subject filling 1 / ${framing} of the frame measures ${framing}`, (): void => {
      assert.equal(measureGrammarShotSize(shot(depth, height, radius), "start"), framing);
    });

  test("a shot without a primary subject is unmeasurable", (): void => {
    assert.equal(
      measureGrammarShotSize({ ...shot(4, 2, 0.5), primarySubject: null }, "end"),
      null,
    );
  });

  test("a subject behind the camera is unmeasurable", (): void => {
    assert.equal(measureGrammarShotSize(shot(-4, 2, 0.5), "start"), null);
  });

  test("a subject with no height or radius is unmeasurable", (): void => {
    assert.equal(measureGrammarShotSize(shot(4, 0, 0), "start"), null);
  });
});
