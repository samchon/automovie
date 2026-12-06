import type {
  IAutoMovieBuiltSpace,
  IAutoMovieConvexSpaceCell,
} from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { builtSpaceSliceBoundary } from "./builtSpaceSliceBoundary";

/** A metre-high cell with unit width in Z and the given X bounds. */
function cell(id: string, low: number, high: number): IAutoMovieConvexSpaceCell {
  return {
    id,
    planes: [
      { normal: { x: -1, y: 0, z: 0 }, offset: -low },
      { normal: { x: 1, y: 0, z: 0 }, offset: high },
      { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
      { normal: { x: 0, y: 1, z: 0 }, offset: 1 },
      { normal: { x: 0, y: 0, z: -1 }, offset: 0 },
      { normal: { x: 0, y: 0, z: 1 }, offset: 1 },
    ],
  };
}

void test("removes an interior cell seam and retains the union perimeter", () => {
  const space: IAutoMovieBuiltSpace = {
    id: "room",
    kind: "room",
    parent: null,
    cells: [cell("west", 0, 1), cell("east", 1, 2)],
  };
  const boundary = builtSpaceSliceBoundary(space, 0.5, {
    min: { x: -1, y: 0, z: -1 },
    max: { x: 3, y: 0, z: 2 },
  });
  assert.equal(boundary.length, 6);
  for (const { from, to } of boundary) {
    assert.equal(from.y, 0.5);
    assert.equal(to.y, 0.5);
    const outsideX = from.x === to.x && (from.x === 0 || from.x === 2);
    const outsideZ = from.z === to.z && (from.z === 0 || from.z === 1);
    assert.ok(outsideX || outsideZ);
    // The two clipping planes can each extend a segment by one nanometre.
    assert.ok(Math.abs(Math.hypot(from.x - to.x, from.z - to.z) - 1) < 3e-9);
  }
});

void test("clips physical wall intervals to the query window at the top of a cell", () => {
  const space: IAutoMovieBuiltSpace = {
    id: "room",
    kind: "room",
    parent: null,
    cells: [cell("room", 0, 1)],
  };
  const window = {
    min: { x: 0.25, y: 7, z: -0.5 },
    max: { x: 0.75, y: 8, z: 1.5 },
  };
  const boundary = builtSpaceSliceBoundary(space, 1, window);
  assert.deepEqual(
    boundary.map(({ from, to }) => [
      Math.min(from.x, to.x),
      Math.max(from.x, to.x),
      from.y,
      to.y,
      from.z + 0,
      to.z + 0,
    ]).sort((a, b) => a[4]! - b[4]!),
    [[0.25, 0.75, 1, 1, 0, 0], [0.25, 0.75, 1, 1, 1, 1]],
  );
  assert.deepEqual(builtSpaceSliceBoundary(space, 1.125, window), []);
});
