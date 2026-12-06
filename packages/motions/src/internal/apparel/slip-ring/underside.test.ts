import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { underside } from "./underside";

/** A quarter turn about a unit axis, signed by `sign`. */
function quarter(axis: "x" | "z", sign: 1 | -1): IAutoMovieQuaternion {
  const s: number = sign * Math.SQRT1_2;
  return axis === "x"
    ? { x: s, y: 0, z: 0, w: Math.SQRT1_2 }
    : { x: 0, y: 0, z: s, w: Math.SQRT1_2 };
}

describe("underside", () => {
  test("names the face turned to face down", () => {
    // +x about x by +90°: +z goes to -y, so the front is down.
    assert.equal(underside(quarter("x", 1)), "front");
    // -90° about x puts -z down.
    assert.equal(underside(quarter("x", -1)), "back");
    // +90° about z takes +x to +y, so -x (right) goes down.
    assert.equal(underside(quarter("z", 1)), "right");
    // -90° about z takes +x down.
    assert.equal(underside(quarter("z", -1)), "left");
  });

  test("keeps the front when every side face is level", () => {
    assert.equal(underside({ x: 0, y: 0, z: 0, w: 1 }), "front");
  });
});
