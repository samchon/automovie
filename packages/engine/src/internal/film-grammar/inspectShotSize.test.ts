import type {
  AutoMovieCameraFraming,
  IAutoMovieGrammarDiagnostic,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IGrammarShotSizes } from "./IGrammarShotSizes";
import { inspectShotSize } from "./inspectShotSize";

function shot(
  primarySubject: string | null,
  declaredShotSize: AutoMovieCameraFraming | null,
): IAutoMovieNormalizedGrammarShot {
  return {
    id: "s1",
    duration: 1,
    camera: {
      start: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        fovY: 60,
        aspect: 1,
      },
      end: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        fovY: 60,
        aspect: 1,
      },
    },
    subjects: [],
    subjectById: new Map(),
    primarySubject,
    declaredShotSize,
    actionAxis: null,
    styleIntent: [],
  };
}

function inspect(
  inspected: IAutoMovieNormalizedGrammarShot,
  sizes: IGrammarShotSizes,
): IAutoMovieGrammarDiagnostic[] {
  const diagnostics: IAutoMovieGrammarDiagnostic[] = [];
  inspectShotSize(diagnostics, inspected, sizes);
  return diagnostics;
}

describe("inspectShotSize", (): void => {
  test("both boundaries at the declared size file nothing", (): void => {
    assert.deepEqual(inspect(shot("a", "close"), { start: "close", end: "close" }), []);
  });

  test("one boundary off the declared size files one warning naming both", (): void => {
    assert.deepEqual(inspect(shot("a", "close"), { start: "close", end: "medium" }), [
      {
        code: "grammar-shot-size",
        severity: "warning",
        shot: "s1",
        previousShot: null,
        fact: 'shot "s1" declares close framing but projects "a" as close -> medium',
        impact:
          "the rendered subject scale does not deliver the authored shot-size hierarchy",
        recovery:
          'move camera "s1" to measure as close, change its lens, or correct the declared framing',
      },
    ]);
  });

  test("an unmeasurable boundary is skipped and named unmeasurable", (): void => {
    assert.equal(inspect(shot("a", "close"), { start: null, end: "close" }).length, 0);
    assert.match(
      inspect(shot("a", "close"), { start: null, end: "wide" })[0]!.fact,
      /as unmeasurable -> wide$/u,
    );
  });

  test("both boundaries unmeasurable file nothing", (): void => {
    assert.deepEqual(inspect(shot("a", "close"), { start: null, end: null }), []);
  });

  test("a shot without a primary subject or a declared size is not checked", (): void => {
    assert.deepEqual(inspect(shot(null, "close"), { start: "wide", end: "wide" }), []);
    assert.deepEqual(inspect(shot("a", null), { start: "wide", end: "wide" }), []);
  });
});
