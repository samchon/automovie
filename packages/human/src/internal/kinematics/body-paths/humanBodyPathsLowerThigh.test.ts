import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_BODY_PATHS_ANSUR_II_AGE } from "./HUMAN_BODY_PATHS_ANSUR_II_AGE";
import { HUMAN_BODY_PATHS_LOWER_THIGH_MODEL } from "./HUMAN_BODY_PATHS_LOWER_THIGH_MODEL";
import { humanBodyPathsLowerThigh } from "./humanBodyPathsLowerThigh";

// Model B's girth at a body mass index, at ANSUR II's mean age.
function girth(male: 0 | 1, stature: number, bmi: number): number {
  const m = HUMAN_BODY_PATHS_LOWER_THIGH_MODEL[male];
  return m.a + m.stature * stature + m.bmi * bmi + m.age * HUMAN_BODY_PATHS_ANSUR_II_AGE[male];
}

// Deurenberg's percent fat at a body mass index, at ANSUR II's mean age.
function fatAt(male: 0 | 1, bmi: number): number {
  return 1.2 * bmi + 0.23 * HUMAN_BODY_PATHS_ANSUR_II_AGE[male] - 10.8 * male - 5.4;
}

describe("humanBodyPathsLowerThigh", () => {
  test("reads model B at the body mass index Deurenberg's relation gives the fat percentage", () => {
    for (const male of [0, 1] as const) {
      const actual: number = humanBodyPathsLowerThigh(male, 1700, fatAt(male, 25));
      assert.ok(Math.abs(actual - girth(male, 1700, 25)) <= 1e-9);
    }
  });

  test("holds the body mass index inside the fit's 17 to 40 kg/m2", () => {
    for (const male of [0, 1] as const) {
      assert.ok(Math.abs(humanBodyPathsLowerThigh(male, 1700, fatAt(male, 10)) - girth(male, 1700, 17)) <= 1e-9);
      assert.ok(Math.abs(humanBodyPathsLowerThigh(male, 1700, fatAt(male, 60)) - girth(male, 1700, 40)) <= 1e-9);
    }
  });

  test("grows with stature by the model's stature slope", () => {
    const fat: number = fatAt(1, 25);
    const slope: number = humanBodyPathsLowerThigh(1, 1800, fat) - humanBodyPathsLowerThigh(1, 1700, fat);
    assert.ok(Math.abs(slope - 100 * HUMAN_BODY_PATHS_LOWER_THIGH_MODEL[1].stature) <= 1e-9);
  });
});
