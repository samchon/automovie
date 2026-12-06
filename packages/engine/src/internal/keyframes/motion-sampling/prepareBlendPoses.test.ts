import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareBlendPoses } from "./prepareBlendPoses";

function root(x: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

describe("prepareBlendPoses", () => {
  const blend = prepareBlendPoses();

  test("averages each axis over the layers that set it, by weight", () => {
    const pose = blend([
      {
        weight: 1,
        pose: { skeleton: "human", root: null, joints: [{ bone: "neck", flexion: 10, abduction: null, twist: null }] },
      },
      {
        weight: 3,
        pose: {
          skeleton: "other",
          root: null,
          joints: [
            { bone: "head", flexion: 4, abduction: null, twist: null },
            { bone: "neck", flexion: 20, abduction: 8, twist: null },
          ],
        },
      },
    ]);
    // Flexion (1 * 10 + 3 * 20) / 4; abduction only from the second layer.
    assert.deepEqual(pose, {
      skeleton: "human",
      root: null,
      joints: [
        { bone: "neck", flexion: 17.5, abduction: 8, twist: null },
        { bone: "head", flexion: 4, abduction: null, twist: null },
      ],
    });
  });

  test("takes the root from the last owning layer, or else the last set root", () => {
    const layer = (x: number | null, ownsRoot?: boolean) => ({
      weight: 1,
      pose: { skeleton: "human", root: x === null ? null : root(x), joints: [] },
      ...(ownsRoot === undefined ? {} : { ownsRoot }),
    });
    assert.deepEqual(blend([layer(1), layer(2), layer(null)]).root, root(2));
    assert.equal(blend([layer(null, true), layer(2)]).root, null);
    assert.deepEqual(blend([layer(1, true), layer(3, true), layer(2)]).root, root(3));
  });

  test("refuses no layers", () => {
    assert.throws(() => blend([]), { message: "blend poses must not be empty" });
  });
});
