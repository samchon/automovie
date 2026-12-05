import type { AutoMovieVector3Tuple, IAutoMovieHumanLoftAperture, IAutoMovieHumanLoftApertureConstruction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftApertureOutline } from "./humanLoftApertureOutline";

describe("humanLoftApertureOutline", () => {
  const aperture = (forward: [number, number, number]): IAutoMovieHumanLoftAperture => ({
    name: "mouth",
    order: 0,
    coefficients: [0, 0, 0],
    forward,
    depth: 2,
  });
  // A square margin in the plane z = 1, with one corner pushed to z = 3.
  const margin: AutoMovieVector3Tuple[] = [
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 3],
    [-1, 1, 1],
  ];

  // The cross products leave signed zeros, so components compare by value.
  const near = (p: readonly number[], q: readonly number[]): boolean =>
    p.length === q.length && p.every((x: number, k: number): boolean => Math.abs(x - q[k]!) < 1e-15);

  test("charts the margin square to its forward direction and widens its depth window by the aperture's depth", () => {
    const outline: IAutoMovieHumanLoftApertureConstruction.IOutline = humanLoftApertureOutline(aperture([0, 0, 1]), margin);
    // lateral = forward x Y = -X and up = lateral x forward = +Y.
    assert.ok(near(outline.lateral, [-1, 0, 0]));
    assert.ok(near(outline.up, [0, 1, 0]));
    assert.ok(near(outline.points.flat(), [1, -1, -1, -1, -1, 1, 1, 1]));
    assert.deepEqual(outline.window, [-1, 5]);
    assert.deepEqual(outline.box, [-1, -1, 1, 1]);
  });

  test("falls back to the X axis for a forward direction near Y", () => {
    const outline: IAutoMovieHumanLoftApertureConstruction.IOutline = humanLoftApertureOutline(aperture([0, 1, 0]), margin);
    assert.ok(near(outline.lateral, [0, 0, -1]));
    assert.ok(near(outline.up, [1, 0, 0]));
  });

  test("files every segment under each row band it spans and each cell of its bounds", () => {
    const outline: IAutoMovieHumanLoftApertureConstruction.IOutline = humanLoftApertureOutline(aperture([0, 0, 1]), margin);
    const grid: IAutoMovieHumanLoftApertureConstruction.IGrid = outline.grid;
    // Four points make a 2 by 2 grid of 1 mm cells over the 2 mm box.
    assert.deepEqual([grid.origin, grid.size, grid.columns, grid.rows], [[-1, -1], 1, 2, 2]);
    // Segment i runs from point i - 1 to point i: the two sides span both rows, the bottom and top edges one each.
    assert.deepEqual(grid.bands, [
      [0, 1, 2],
      [0, 2, 3],
    ]);
    // The bottom edge (segment 1, from (1, -1) to (-1, -1)) fills both bottom cells and neither top one.
    assert.deepEqual(
      grid.cells.map((cell: number[]): boolean => cell.includes(1)),
      [true, true, false, false],
    );
  });
});
