import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { classifyMotionLocomoteGroundDisplacement } from "./classifyMotionLocomoteGroundDisplacement";

describe("classifyMotionLocomoteGroundDisplacement", (): void => {
  test("measures ground and travel distance", (): void => {
    assert.deepEqual(classifyMotionLocomoteGroundDisplacement({ x: 3, y: 12, z: 4 }), {
      groundDistance: 5,
      travelDistance: 13,
      alreadyThere: false,
      verticalOnly: false,
    });
  });

  test("calls a micrometre-scale displacement already there, not vertical", (): void => {
    const result = classifyMotionLocomoteGroundDisplacement({ x: 1e-9, y: 1e-9, z: 0 });
    assert.equal(result.alreadyThere, true);
    assert.equal(result.verticalOnly, false);
  });

  test("calls a rise with no ground travel vertical only", (): void => {
    const result = classifyMotionLocomoteGroundDisplacement({ x: 0, y: 2, z: 1e-9 });
    assert.equal(result.alreadyThere, false);
    assert.equal(result.verticalOnly, true);
  });
});
