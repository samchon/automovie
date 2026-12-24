import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareAdmitArticulatedRotation } from "./prepareAdmitArticulatedRotation";

/** A refusal naming `ball.<axis>`, its value and the declared interval. */
function violates(axis: string, degrees: number, min: number, max: number): { name: string; message: string } {
  return { name: "RangeError", message: `Articulated ball.${axis} ${degrees} violates its declared range [${min}, ${max}]` };
}

describe("prepareAdmitArticulatedRotation", () => {
  test("admits anything under a free limit", () => {
    prepareAdmitArticulatedRotation("ball", { type: "free" })({ flexion: 400, abduction: null, twist: null });
  });

  test("checks each angle against its range and holds an axis without one at zero", () => {
    const admit = prepareAdmitArticulatedRotation("ball", {
      type: "clinical",
      constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: { min: -20, max: 20 } },
    });
    admit({ flexion: 45, abduction: 0, twist: -20 });
    admit({ flexion: null, abduction: null, twist: null });
    assert.throws(() => admit({ flexion: 91, abduction: null, twist: null }), violates("flexion", 91, 0, 90));
    assert.throws(() => admit({ flexion: 0, abduction: 1, twist: null }), violates("abduction", 1, 0, 0));
    assert.throws(() => admit({ flexion: 0, abduction: null, twist: 21 }), violates("twist", 21, -20, 20));
  });

  test("tells every angle that leaves its range and goes on", () => {
    const told: (string | number | null)[] = [];
    prepareAdmitArticulatedRotation("ball", {
      type: "clinical",
      constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: null },
    })({ flexion: 100, abduction: 0, twist: 5 }, (_segments, _reason, value) => told.push(value));
    assert.deepEqual(told, [100, 5]);
  });

  test("admits an angle up to 0.001 radians past its bound, 0.0573 degrees, and none beyond", () => {
    const admit = prepareAdmitArticulatedRotation("ball", {
      type: "clinical",
      constraint: { flexion: { min: -40, max: 60 }, abduction: null, twist: null },
    });
    admit({ flexion: -40.057, abduction: 0, twist: 0 });
    admit({ flexion: 60.057, abduction: 0.057, twist: null });
    assert.throws(() => admit({ flexion: -40.058, abduction: null, twist: null }), violates("flexion", -40.058, -40, 60));
    assert.throws(() => admit({ flexion: 0, abduction: 0.058, twist: null }), violates("abduction", 0.058, 0, 0));
  });
});
