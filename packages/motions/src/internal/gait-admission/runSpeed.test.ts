import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRunBody } from "./IRunBody";
import { runSpeed } from "./runSpeed";

/** Rounding of one square root of a product, m/s. */
const ROUNDING: number = 1e-12;

const HIP: number = 0.9;
const BODY: IRunBody = { measure: { hipHeight: HIP } };

describe("runSpeed", () => {
  test("runs each pace at its Froude number, v = sqrt(Fr g l)", () => {
    // Froude numbers of the jog, run and sprint: 0.6, 1.3 and 5.
    const g: number = AutoMovieEngineGravity.STANDARD;
    for (const [pace, froude] of [
      ["jog", 0.6],
      ["run", 1.3],
      ["sprint", 5],
    ] as const)
      assert.ok(Math.abs(runSpeed(BODY, pace) - Math.sqrt(froude * g * HIP)) <= ROUNDING, pace);
  });

  test("runs the run pace when none is given", () => {
    assert.equal(runSpeed(BODY), runSpeed(BODY, "run"));
  });

  test("scales with the square root of the hip height", () => {
    const long: IRunBody = { measure: { hipHeight: 4 * HIP } };
    assert.ok(Math.abs(runSpeed(long, "jog") - 2 * runSpeed(BODY, "jog")) <= ROUNDING);
  });
});
