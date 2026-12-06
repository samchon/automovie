import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IComposed } from "./IComposed";
import { searched } from "./searched";

const Q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

// A convex miss with its least at 37 degrees of flexion.
function composed(value: number): IComposed {
  return { joint: { bone: "leftLowerArm", flexion: value, abduction: null, twist: null }, quaternion: Q, error: (value - 37) ** 2 };
}

describe("searched", () => {
  test("finds the least error of a unimodal miss inside the interval by golden sections", () => {
    assert.ok(Math.abs(searched([0, 100], composed).joint.flexion! - 37) <= 1e-5);
  });

  test("ends at the nearer endpoint when the least lies outside", () => {
    // 40 golden sections shrink 100 by 0.618^40, about 4e-7.
    assert.ok(Math.abs(searched([50, 150], composed).joint.flexion! - 50) <= 1e-5);
  });
});
