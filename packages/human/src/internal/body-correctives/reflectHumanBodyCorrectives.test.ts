import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";
import { expect, it } from "vitest";

import { reflectHumanBodyCorrectives } from "./reflectHumanBodyCorrectives";

const empty: IAutoMovieMeshSkinCorrectives.IRows = {
  starts: new Uint32Array(1), columns: new Uint32Array(0), values: new Float32Array(0),
};
const correctives: IAutoMovieMeshSkinCorrectives = {
  network: { vertices: 9, hidden: empty, output: empty, blend: empty },
  joints: [], swings: [], turns: [], carriers: [],
  moved: [0, 1, 4],
  places: {
    starts: Uint32Array.of(0, 3, 4, 6),
    columns: Uint32Array.of(0, 1, 2, 3, 6, 7),
    values: Float32Array.of(0.5, 0.25, 0.25, 1, 0.5, 0.5),
  },
};

it("a moved vertex learns the row of its reflection, and a pair moves together", () => {
  // Vertices 0 and 1 reflect each other, 2 and 4 do, and 3 lies on the plane.
  const { moved, places, reflection } =
    reflectHumanBodyCorrectives(correctives, Int32Array.of(1, 0, 4, 3, 2));
  expect(Array.from(moved)).toEqual([0, 1, 2, 4]);
  expect(Array.from(places.starts)).toEqual([0, 3, 4, 4, 6]);
  expect(places.columns).toBe(correctives.places.columns);
  expect(places.values).toBe(correctives.places.values);
  expect(Array.from(reflection!)).toEqual([1, 0, 3, 2]);
});

it("a skin with an unpaired moved vertex keeps its correctives", () => {
  expect(reflectHumanBodyCorrectives(correctives, Int32Array.of(1, 0, -1, 3, -1))).toBe(correctives);
});
