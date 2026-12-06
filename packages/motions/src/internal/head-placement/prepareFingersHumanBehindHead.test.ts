import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFingersHumanBehindHead } from "./prepareFingersHumanBehindHead";

describe("prepareFingersHumanBehindHead", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const behind = { x: 0, y: 0, z: -1 };

  test("lies on the skin, unit long and pointing up the head", () => {
    for (const side of ["left", "right"] as const) {
      const fingers = prepareFingersHumanBehindHead(side)(identity)(behind);
      assert.ok(Math.abs(AutoMovieEngineVector3.length(fingers) - 1) < 1e-12);
      assert.ok(Math.abs(AutoMovieEngineVector3.dot(fingers, behind)) < 1e-12);
      assert.ok(fingers.y > 0);
    }
  });

  test("points each hand toward the midline, the two mirrored", () => {
    const left = prepareFingersHumanBehindHead("left")(identity)(behind);
    const right = prepareFingersHumanBehindHead("right")(identity)(behind);
    // The head link's +X is the body's left, so the left hand points to -X.
    assert.ok(left.x < 0 && right.x > 0);
    assert.ok(Math.abs(left.x + right.x) < 1e-15 && left.y === right.y);
  });
});
