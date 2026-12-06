import type { IAutoMovieKeyframe, IAutoMovieMotion, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleRoot } from "./prepareSampleRoot";

function key(time: number, root: IAutoMovieTransform | null): IAutoMovieKeyframe {
  return { time, easing: "linear", bezier: null, expression: null, pose: { skeleton: "human", root, joints: [] } };
}

function at(x: number): IAutoMovieTransform {
  return { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
}

describe("prepareSampleRoot", () => {
  test("lerps the root between keys and holds a key's own root at it", () => {
    const motion: IAutoMovieMotion = {
      id: "walk",
      skeleton: "human",
      duration: 2,
      loop: "none",
      keyframes: [key(0, at(0)), key(2, at(4))],
    };
    const root = prepareSampleRoot(motion);
    assert.deepEqual(root(0.5)!.translation, { x: 1, y: 0, z: 0 });
    assert.equal(root(2), motion.keyframes[1]!.pose.root);
  });

  test("reads no root where no key sets one", () => {
    const motion: IAutoMovieMotion = {
      id: "stand",
      skeleton: "human",
      duration: 1,
      loop: "none",
      keyframes: [key(0, null), key(1, null)],
    };
    assert.equal(prepareSampleRoot(motion)(0.5), null);
  });
});
