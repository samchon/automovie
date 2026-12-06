import { AutoMovieEngineGravity } from "@automovie/engine";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { required } from "./required";

describe("required", () => {
  const g: number = AutoMovieEngineGravity.STANDARD;

  test("divides the horizontal acceleration's norm by gravity on level ground", () => {
    // (3, 0, 4) has a horizontal norm of 5.
    assert.equal(required({ x: 3, y: 0, z: 4 }), 5 / g);
  });

  test("adds the vertical acceleration to the given gravity", () => {
    assert.equal(required({ x: 3, y: 2, z: 4 }, 8), 5 / 10);
    assert.equal(required({ x: 0, y: 1, z: 0 }, 9), 0);
  });

  test("needs infinite friction once the body is no longer pressed on the floor", () => {
    assert.equal(required({ x: 1, y: -g, z: 0 }), Infinity);
    assert.equal(required({ x: 1, y: -2 * g, z: 0 }), Infinity);
  });
});
