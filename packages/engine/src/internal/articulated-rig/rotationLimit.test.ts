import type { IAutoMovieJointLimitRotation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotationLimit } from "./rotationLimit";

describe("rotationLimit", () => {
  test("copies a free limit", () => {
    assert.deepEqual(rotationLimit({ type: "free" }), { type: "free" });
  });

  test("copies a cone limit and refuses a swing outside half a turn or a reversed twist", () => {
    const cone: IAutoMovieJointLimitRotation = { type: "cone", swing: 40, twist: { min: -10, max: 20 } };
    const copied = rotationLimit(cone);
    assert.deepEqual(copied, cone);
    assert.notEqual(copied, cone);
    assert.throws(() => rotationLimit({ type: "cone", swing: 181, twist: { min: 0, max: 0 } }), RangeError);
    assert.throws(() => rotationLimit({ type: "cone", swing: -1, twist: { min: 0, max: 0 } }), RangeError);
    assert.throws(() => rotationLimit({ type: "cone", swing: 40, twist: { min: 5, max: -5 } }), /ordered endpoints/);
  });

  test("copies a swing-twist limit with its reach only when declared", () => {
    assert.deepEqual(rotationLimit({ type: "swing-twist", limit: { twist: { min: -5, max: 5 }, reach: 60 } }), {
      type: "swing-twist",
      limit: { twist: { min: -5, max: 5 }, reach: 60 },
    });
    const bare = rotationLimit({ type: "swing-twist", limit: { twist: { min: -5, max: 5 } } });
    assert.equal(bare.type === "swing-twist" && "reach" in bare.limit, false);
  });

  test("copies a clinical limit's ranges and keeps its other fields", () => {
    const copied = rotationLimit({
      type: "clinical",
      constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: { min: -20, max: 20 }, swingDeg: 70 },
    });
    assert.deepEqual(copied, {
      type: "clinical",
      constraint: { flexion: { min: 0, max: 90 }, abduction: null, twist: { min: -20, max: 20 }, swingDeg: 70 },
    });
    assert.throws(
      () => rotationLimit({ type: "clinical", constraint: { flexion: { min: 90, max: 0 }, abduction: null, twist: null } }),
      /ordered endpoints/,
    );
  });
});
