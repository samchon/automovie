import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanMaterialContactPerimeter } from "./humanMaterialContactPerimeter";

const FACE: IAutoMovieAffordance = {
  id: "support",
  kind: "surface",
  frame: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 2, y: 4, z: 3 },
  },
  extent: null,
};

test("scales a declared outline in its own plane and preserves its order", () => {
  assert.deepEqual(
    humanMaterialContactPerimeter({
      ...FACE,
      outline: [
        { x: 1, y: 0, z: 1 },
        { x: 2, y: 0, z: 1 },
        { x: 1, y: 0, z: 2 },
      ],
    }),
    [
      { x: 2, y: 0, z: 3 },
      { x: 4, y: 0, z: 3 },
      { x: 2, y: 0, z: 6 },
    ],
  );
});

test("centres ordinary depth but ends seat depth at the front edge", () => {
  for (const [kind, start, end] of [
    ["surface", -3, 3],
    ["seat", -6, 0],
  ] as const) {
    assert.deepEqual(
      humanMaterialContactPerimeter({ ...FACE, kind, width: 2, depth: 2 }),
      [
        { x: -2, y: 0, z: start },
        { x: 2, y: 0, z: start },
        { x: 2, y: 0, z: end },
        { x: -2, y: 0, z: end },
      ],
    );
  }
  assert.equal(humanMaterialContactPerimeter({ ...FACE, width: 2 }), undefined);
});
