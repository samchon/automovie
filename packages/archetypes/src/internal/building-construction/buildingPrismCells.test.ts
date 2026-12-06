import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieConvexSpaceCell, IAutoMovieRegionTriangulation, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildingFrame } from "./buildingFrame";
import { buildingPrismCells } from "./buildingPrismCells";

const SQUARE: IAutoMovieRegionTriangulation = {
  points: [
    { x: 0, y: 0 },
    { x: 2, y: 0 },
    { x: 2, y: 2 },
    { x: 0, y: 2 },
  ],
  sourceIndices: [0, 1, 2, 3],
  rings: [{ start: 0, count: 4 }],
  triangles: [0, 1, 2, 0, 2, 3],
  area: 4,
};

function inside(cell: IAutoMovieConvexSpaceCell, point: IAutoMovieVector3): boolean {
  return cell.planes.every((plane): boolean => AutoMovieEngineVector3.dot(plane.normal, point) <= plane.offset + 1e-12);
}

test("makes one five-plane prism per triangle between the floor and the ceiling", (): void => {
  const cells = buildingPrismCells(SQUARE, buildingFrame({ x: 0, y: 3, z: 0 }), 0.5, 2);
  assert.deepEqual(
    cells.map((cell): string => cell.id),
    ["0", "1"],
  );
  for (const cell of cells) {
    assert.equal(cell.planes.length, 5);
    assert.deepEqual(cell.planes[0], { normal: { x: 0, y: -1, z: 0 }, offset: -3.5 });
    assert.deepEqual(cell.planes[1], { normal: { x: 0, y: 1, z: 0 }, offset: 5.5 });
  }
});

test("covers each plan triangle exactly, with the plan's planar Y on world Z", (): void => {
  const [lower, upper] = buildingPrismCells(SQUARE, buildingFrame({ x: 0, y: 0, z: 0 }), 0, 1);
  assert.ok(lower && upper);
  assert.equal(inside(lower, { x: 1.5, y: 0.5, z: 0.5 }), true);
  assert.equal(inside(lower, { x: 0.5, y: 0.5, z: 1.5 }), false);
  assert.equal(inside(upper, { x: 0.5, y: 0.5, z: 1.5 }), true);
  assert.equal(inside(upper, { x: 1, y: 0.5, z: 1 }), true);
  assert.equal(inside(lower, { x: 1, y: 0.5, z: 1 }), true);
  assert.equal(inside(lower, { x: 1.5, y: 1.5, z: 0.5 }), false);
  assert.equal(inside(lower, { x: 2.5, y: 0.5, z: 0.5 }), false);
});

test("carries the cells with a yawed building root", (): void => {
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(AutoMovieEngineVector3.create(0, 1, 0))(90);
  const [lower] = buildingPrismCells(SQUARE, buildingFrame({ x: 10, y: 0, z: 0 }, turn), 0, 1);
  assert.ok(lower);
  // Plan (1.5, 0.5) at XZ (1.5, 0.5) yaws a quarter turn to (0.5, -1.5), then shifts by +10 X.
  assert.equal(inside(lower, { x: 10.5, y: 0.5, z: -1.5 }), true);
  assert.equal(inside(lower, { x: 11.5, y: 0.5, z: 0.5 }), false);
});
