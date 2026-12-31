import type { IAutoMovieSpace, IAutoMovieSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySpace } from "../../space/AutoMovieGeometrySpace";
import { planEntry } from "../space-footprint/planEntry";
import { prepareGroundUnder } from "./prepareGroundUnder";

test("only an overlapping plan asks for containment and height", () => {
  for (const n of [24, 48]) {
    let contains: number = 0;
    let heights: number = 0;
    const rows = Array.from({ length: n }, (_, index) => ({
      bounds: planEntry(index, index * 3, index * 3 + 1, 0, 1),
      contains: ({ x }: { x: number }) => {
        ++contains;
        return 3 * index <= x && x <= 3 * index + 1;
      },
      height: () => { ++heights; return index; },
    }));
    const under = prepareGroundUnder(rows);
    assert.equal(under({ x: -1, z: 0 }), null);
    assert.deepEqual([contains, heights], [0, 0]);
    const point = { x: 3 * (n - 1), z: 1 };
    assert.deepEqual(under(point), { index: n - 1, height: n - 1 });
    assert.deepEqual([contains, heights], [1, 1]);
    contains = 0;
    assert.deepEqual(rows.filter((row) => row.contains(point)), [rows[n - 1]]);
    assert.equal(contains, n);
  }
});

test("space retains hole rims and lets a nonwalkable roof hide the floor", () => {
  const rectangle = (x: number, z: number, width: number, depth: number) => [
    { x, y: 0, z }, { x: x + width, y: 0, z },
    { x: x + width, y: 0, z: z + depth }, { x, y: 0, z: z + depth },
  ];
  const floor: IAutoMovieSurface = {
    id: "floor", kind: "floor", polygon: rectangle(0, 0, 100, 3),
    height: { kind: "constant", value: 1 },
  };
  const roof: IAutoMovieSurface = {
    ...floor, kind: "roof", id: "roof", height: { kind: "constant", value: 4 },
    holes: Array.from({ length: 30 }, (_, i) => rectangle(1 + i * 3, 1, 1, 1)),
  };
  const space: IAutoMovieSpace = { id: "hall", surfaces: [floor, roof], walkable: ["floor"] };
  const at = AutoMovieGeometrySpace.prepareHeightAt(space);
  for (const i of [29, 0, 13]) {
    const x: number = 1 + 3 * i;
    assert.equal(at(x + 0.5, 1.5), 1);
    assert.equal(at(x, 1.5), null);
    assert.equal(at(x, 1.5, 2), 1);
  }
});
