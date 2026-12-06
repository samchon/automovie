import type { IAutoMovieKeyframe, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareRootBetween } from "./prepareRootBetween";

function key(root: IAutoMovieTransform | null): IAutoMovieKeyframe {
  return { time: 0, easing: "linear", bezier: null, expression: null, pose: { skeleton: "human", root, joints: [] } };
}

describe("prepareRootBetween", () => {
  test("lerps from an unset root at the identity to the far key's root", () => {
    const far: IAutoMovieTransform = {
      translation: { x: 4, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 3, y: 1, z: 1 },
    };
    const root = prepareRootBetween(key(null), key(far))(0.25)!;
    assert.deepEqual(root.translation, { x: 1, y: 0, z: 0 });
    assert.deepEqual(root.scale, { x: 1.5, y: 1, z: 1 });
    assert.equal(prepareRootBetween(key(null), key(null))(0.25), null);
  });
});
