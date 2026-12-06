import type {
  AutoMovieCameraFraming,
  IAutoMovieGrammarCameraObservation,
  IAutoMovieGrammarShotObservation,
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IGrammarShotSizes } from "./IGrammarShotSizes";
import { prepareGrammarShotSizes } from "./prepareGrammarShotSizes";

/** A 90° square camera at the origin looking down -z. */
const CAMERA: IAutoMovieGrammarCameraObservation = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  fovY: 90,
  aspect: 1,
};

interface ICounted {
  shot: IAutoMovieNormalizedGrammarShot;
  reads: { start: number; end: number };
}

/**
 * A shot whose camera counts each boundary read. Its subject occupies a
 * quarter of the frame at the start (wide) and 1 / 0.28 at the end (close).
 */
function shot(
  id: string,
  primarySubject: string | null,
  declaredShotSize: AutoMovieCameraFraming | null,
): ICounted {
  const reads: ICounted["reads"] = { start: 0, end: 0 };
  const camera: IAutoMovieGrammarShotObservation.ICamera = {
    get start(): IAutoMovieGrammarCameraObservation {
      ++reads.start;
      return CAMERA;
    },
    get end(): IAutoMovieGrammarCameraObservation {
      ++reads.end;
      return CAMERA;
    },
  };
  const subjects: IAutoMovieGrammarSubjectObservation[] =
    primarySubject === null
      ? []
      : [
          {
            id: primarySubject,
            start: { x: 0, y: 0, z: -4 },
            end: { x: 0, y: 0, z: -0.28 },
            height: 2,
            radius: 0.1,
            eyeline: null,
          },
        ];
  return {
    reads,
    shot: {
      id,
      duration: 1,
      camera,
      subjects,
      subjectById: new Map(
        subjects.map(
          (subject: IAutoMovieGrammarSubjectObservation): [string, IAutoMovieGrammarSubjectObservation] => [
            subject.id,
            subject,
          ],
        ),
      ),
      primarySubject,
      declaredShotSize,
      actionAxis: null,
      styleIntent: [],
    },
  };
}

describe("prepareGrammarShotSizes", (): void => {
  // Demand: the first start only when declared; every later start; an end
  // when declared or when the next shot shares the primary subject.
  const shots: ICounted[] = [
    shot("s0", "a", null),
    shot("s1", "a", "wide"),
    shot("s2", "b", null),
    shot("s3", null, null),
  ];
  const sizes: IGrammarShotSizes[] = prepareGrammarShotSizes(
    shots.map((counted: ICounted): IAutoMovieNormalizedGrammarShot => counted.shot),
  );

  test("measures each boundary a check reads and leaves the rest null", (): void => {
    assert.deepEqual(sizes, [
      { start: null, end: "close" },
      { start: "wide", end: "close" },
      { start: "wide", end: null },
      { start: null, end: null },
    ]);
  });

  test("measures each demanded boundary exactly once and no other", (): void => {
    assert.deepEqual(
      shots.map((counted: ICounted): ICounted["reads"] => counted.reads),
      [
        { start: 0, end: 1 },
        { start: 1, end: 1 },
        { start: 1, end: 0 },
        // A shot with no primary subject is null before its camera is read.
        { start: 0, end: 0 },
      ],
    );
  });

  test("a declared first shot measures its start", (): void => {
    assert.deepEqual(prepareGrammarShotSizes([shot("s", "a", "wide").shot]), [
      { start: "wide", end: "close" },
    ]);
  });

  test("an empty edit prepares nothing", (): void => {
    assert.deepEqual(prepareGrammarShotSizes([]), []);
  });
});
