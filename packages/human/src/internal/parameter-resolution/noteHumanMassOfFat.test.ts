import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../test/people/HUMAN_TEST_PEOPLE";
import { noteHumanMassOfFat } from "./noteHumanMassOfFat";

/** A woman of 1630 mm with a share of fat. */
const woman = (bodyFatPercentage: number, ageYears: number, waistCircumference?: number): IAutoMovieHumanParameters => ({
  ...HUMAN_TEST_PEOPLE.averageWoman.params,
  body: {
    anatomy: { sex: "female", stature: 1630, bodyFatPercentage, ...(waistCircumference === undefined ? {} : { waistCircumference }) },
    ageYears,
  },
});

test("a share of fat that gives no positive mass is told with the age and the mass", (): void => {
  // (8 - 0.23 * 60 + 5.4) / 1.2 = -1/3 kg/m2, on 1.63 m.
  const [finding, ...others]: IAutoMovieHumanError[] = noteHumanMassOfFat(woman(8, 60));
  assert.ok(finding !== undefined && others.length === 0);
  assert.deepEqual([finding.path, finding.value, finding.severity], ["$.body.anatomy.bodyFatPercentage", 8, "warning"]);
  assert.match(finding.reason, /8 percent at 60 years gives a mass of -0\.88/u);
  for (const usual of [woman(8, 20), woman(30, 60), woman(8, 60, 700)]) assert.deepEqual(noteHumanMassOfFat(usual), []);
});

test("the person is built all the same, and the finding goes with it", (): void => {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const { body } = woman(8, 60);
    const result = compiler.model.product({ type: "human", id: "person", parameters: { body }, massKg: 60 }, { type: "rig" });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.ok(result.warnings?.some(({ reason }) => reason.includes("8 percent at 60 years")));
  } finally {
    compiler.close();
  }
});
