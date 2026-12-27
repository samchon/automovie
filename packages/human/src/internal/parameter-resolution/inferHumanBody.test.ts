import type { IAutoMovieHumanBodyAnatomy, IAutoMovieHumanError, IAutoMovieHumanSurveyPrior } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inferHumanBody } from "./inferHumanBody";

const MASS = { type: "mass", ageYears: 30, massKg: 64 } as const;
const BMI = { type: "bmi", ageYears: 30, bmi: 25 } as const;

test.each([
  [MASS, undefined, 1], [BMI, 1600, 1], [BMI, undefined, 2], [BMI, -1, 2],
] as const)("reads the observations for %o with stature %s in %s passes", (prior: IAutoMovieHumanSurveyPrior, stature, passes): void => {
  let reads: number = 0;
  const observed: IAutoMovieHumanBodyAnatomy = {
    sex: "female", stature, cervicaleHeight: 1500, acromialHeight: 1350, acrossBackShoulderWidth: 250,
  };
  // A nonenumerable survey entry is read by the population, never by object spread or serialization.
  Object.defineProperty(observed, "waistBreadth", { get(): number { ++reads; return 235; } });
  const notes: IAutoMovieHumanError[] = [];
  const result = inferHumanBody(observed, prior, "body", "chestBreadth", notes);
  assert.equal(reads, passes);
  assert.equal(notes.length, 1);
  assert.equal(notes[0]!.severity, "warning");
  if (stature === 1600) {
    const same = inferHumanBody(observed, MASS, "body", "chestBreadth");
    assert.deepEqual(result.inferred, same.inferred);
    assert.deepEqual(result.missing, same.missing);
  }
});
