import type { IAutoMovieProfilePoint } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { separatedBuildingTriangles } from "./separatedBuildingTriangles";

const UNIT: IAutoMovieProfilePoint[] = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
];

function shifted(dx: number, dy: number): IAutoMovieProfilePoint[] {
  return UNIT.map((p: IAutoMovieProfilePoint): IAutoMovieProfilePoint => ({ x: p.x + dx, y: p.y + dy }));
}

test("finds a separating edge for disjoint triangles", (): void => {
  assert.equal(separatedBuildingTriangles(UNIT, shifted(2, 0)), true);
  assert.equal(separatedBuildingTriangles(UNIT, shifted(0.6, 0.6)), true);
});

test("treats triangles that share only an edge or a vertex as separated", (): void => {
  const across: IAutoMovieProfilePoint[] = [
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
  assert.equal(separatedBuildingTriangles(UNIT, across), true);
  assert.equal(separatedBuildingTriangles(UNIT, shifted(1, 0)), true);
});

test("finds no separating edge for overlapping triangles, from either side", (): void => {
  const overlap: IAutoMovieProfilePoint[] = shifted(0.25, 0.25);
  assert.equal(separatedBuildingTriangles(UNIT, overlap), false);
  assert.equal(separatedBuildingTriangles(overlap, UNIT), false);
  assert.equal(separatedBuildingTriangles(UNIT, UNIT), false);
});
