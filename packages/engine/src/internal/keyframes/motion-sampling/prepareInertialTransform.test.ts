import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInertialTransform } from "./prepareInertialTransform";

function at(x: number, scale: number = 1): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: scale, y: scale, z: scale },
  };
}

describe("prepareInertialTransform", () => {
  // The source moved 1 m in the step to the cut; the target rests at 0.
  const blend = prepareInertialTransform([at(0), at(1)], [at(0), at(0)], 1, 1, true);

  test("adds the decaying translation offset to the target frame and keeps its scale", () => {
    // x = v = 1 over T = 1: s^4 (6 - 5s), so 1 at the cut and 7/32 at s = 1/2.
    assert.deepEqual(blend(0, at(0, 2)), { ...at(1, 2) });
    assert.equal(blend(0.5, at(3)).translation.x, 3 + 7 / 32);
    assert.deepEqual(blend(1, at(3)).translation, { x: 3, y: 0, z: 0 });
  });

  test("returns a scale of its own", () => {
    const frame: IAutoMovieTransform = at(0, 2);
    assert.notEqual(blend(0.5, frame).scale, frame.scale);
  });
});
