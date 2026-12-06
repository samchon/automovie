import type { IAutoMovieHumanHandMeasures } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanArmConstructionExpected } from "./humanArmConstructionExpected";

const TOLERANCE: number = 1e-9;
const KEYS: readonly (keyof IAutoMovieHumanHandMeasures)[] = ["length", "palm", "breadth", "thumb"];

describe("humanArmConstructionExpected", () => {
  test("scales every measure by the calibration millimetres per world millimetre", () => {
    const one: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(1700, 180, 1);
    const three: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(1700, 180, 3);
    for (const key of KEYS) assert.ok(Math.abs(three[key] - 3 * one[key]) <= TOLERANCE, key);
  });

  test("reads each measure as a line in stature and hand tape", () => {
    // An affine law takes the midpoint of two inputs to the midpoint of
    // their outputs, in each variable separately.
    const a: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(1500, 160, 1);
    const b: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(1900, 200, 1);
    const m: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(1700, 180, 1);
    const c: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(1500, 200, 1);
    const d: IAutoMovieHumanHandMeasures = humanArmConstructionExpected(1900, 160, 1);
    for (const key of KEYS) {
      assert.ok(Math.abs(a[key] + b[key] - 2 * m[key]) <= TOLERANCE, key);
      assert.ok(Math.abs(c[key] + d[key] - 2 * m[key]) <= TOLERANCE, key);
    }
  });
});
