import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import { expect, it } from "vitest";

import { reflectHumanBodyCorrectives } from "./reflectHumanBodyCorrectives";

const empty: IAutoMovieMeshSkinCorrectives.IRows = {
  starts: new Uint32Array(1), columns: new Uint32Array(0), values: new Float32Array(0),
};
const correctives: IAutoMovieMeshSkinCorrectives = {
  network: { vertices: 9, hidden: empty, output: empty, blend: empty },
  joints: [], swings: [], turns: [],
  moved: [0, 1, 4],
  corners: [0, 1, 2, 3, 4, 5, 6, 7, 8],
  shares: [0.5, 0.25, 0.25, 1, 0, 0, 0, 1, 0],
};

it("a moved vertex learns the place of its reflection, and a pair moves together", () => {
  // Vertices 0 and 1 reflect each other, 2 and 4 do, and 3 lies on the plane.
  const { moved, corners, shares, reflection } =
    reflectHumanBodyCorrectives(correctives, Int32Array.of(1, 0, 4, 3, 2));
  expect(Array.from(moved)).toEqual([0, 1, 2, 4]);
  expect(Array.from(corners)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 6, 7, 8]);
  expect(Array.from(shares)).toEqual([0.5, 0.25, 0.25, 1, 0, 0, 0, 0, 0, 0, 1, 0]);
  expect(Array.from(reflection!.corners)).toEqual([3, 4, 5, 0, 1, 2, 6, 7, 8, 6, 7, 8]);
  expect(Array.from(reflection!.shares)).toEqual([1, 0, 0, 0.5, 0.25, 0.25, 0, 1, 0, 0, 0, 0]);
});

it("a skin with an unpaired moved vertex keeps its correctives", () => {
  expect(reflectHumanBodyCorrectives(correctives, Int32Array.of(1, 0, -1, 3, -1))).toBe(correctives);
});
