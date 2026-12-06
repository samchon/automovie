import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceJointTargetCompute } from "./preparePhysicalStanceJointTargetCompute";

describe("preparePhysicalStanceJointTargetCompute", () => {
  const s: number = Math.SQRT1_2;
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const near = (actual: object, expected: object): void => {
    for (const [key, value] of Object.entries(expected))
      assert.ok(Math.abs((actual as Record<string, number>)[key]! - value) < 1e-12, `${key}: ${JSON.stringify(actual)}`);
  };
  const pair = { parent: identity, child: identity, parentSpin: zero, childSpin: zero };
  const plain = preparePhysicalStanceJointTargetCompute({ parentFrame: identity, childFrame: identity });

  test("expresses the child's frame and relative spin in the parent's joint frame", () => {
    // A quarter turn about y in the parent frame: the target is its inverse
    // and world x reads as joint z.
    const turned = preparePhysicalStanceJointTargetCompute({ parentFrame: { x: 0, y: s, z: 0, w: s }, childFrame: identity });
    const out = turned({ role: "posture", actual: pair, goal: { ...pair, childSpin: { x: 1, y: 0, z: 0 } } });
    near(out.target, { x: 0, y: -s, z: 0, w: s });
    near(out.velocity, { x: 0, y: 0, z: 1 });
  });

  test("tracks the goal pair for posture", () => {
    const quarter: IAutoMovieQuaternion = { x: 0, y: 0, z: s, w: s };
    const out = plain({ role: "posture", actual: pair, goal: { parent: quarter, child: quarter, parentSpin: zero, childSpin: { x: 1, y: 0, z: 0 } } });
    near(out.target, identity);
    near(out.velocity, { x: 0, y: -1, z: 0 });
  });

  test("holds a planted limb's latched attitude under the actual parent", () => {
    const latched: IAutoMovieQuaternion = { x: s, y: 0, z: 0, w: s };
    const out = plain({
      role: "planted",
      latched,
      actual: { ...pair, child: { x: 0, y: 1, z: 0, w: 0 } },
      goal: { ...pair, parentSpin: { x: 0, y: 1, z: 0 }, childSpin: { x: 0, y: 2, z: 0 } },
    });
    near(out.target, latched);
    near(out.velocity, { x: 0, y: 1, z: 0 });
  });

  test("drives a stance hip from the intended trunk to the actual thigh", () => {
    const thigh: IAutoMovieQuaternion = { x: s, y: 0, z: 0, w: s };
    const out = plain({
      role: "hip",
      intended: { rotation: identity, spin: { x: 0, y: 0, z: 1 } },
      actual: { ...pair, child: thigh, childSpin: { x: 0, y: 0, z: 3 } },
      goal: pair,
    });
    near(out.target, thigh);
    near(out.velocity, { x: 0, y: 0, z: 2 });
  });

  test("releases the trunk's twist and spin about the release axis", () => {
    const release: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const sin30: number = Math.sin(Math.PI / 6);
    const cos30: number = Math.cos(Math.PI / 6);
    const about = (rotation: IAutoMovieQuaternion) =>
      plain({
        role: "hip",
        release,
        intended: { rotation, spin: { x: 1, y: 0, z: 5 } },
        actual: { ...pair, parentSpin: { x: 0, y: 0, z: 2 }, childSpin: { x: 1, y: 0, z: 2 } },
        goal: pair,
      });
    // A turn about the axis is released whole; the spin along it becomes the
    // actual parent's 2, leaving (1, 0, 2) against the thigh's (1, 0, 2).
    const twist = about({ x: 0, y: 0, z: sin30, w: cos30 });
    near(twist.target, identity);
    near(twist.velocity, zero);
    // A turn across the axis is kept.
    near(about({ x: sin30, y: 0, z: 0, w: cos30 }).target, { x: -sin30, y: 0, z: 0, w: cos30 });
  });
});
