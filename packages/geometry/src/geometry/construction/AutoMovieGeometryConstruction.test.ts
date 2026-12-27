import type { IAutoMovieConstructionCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryConstruction } from "./AutoMovieGeometryConstruction";

describe("AutoMovieGeometryConstruction", (): void => {
  test("marks every kind of curve under the object that its form was built into", (): void => {
    const curves: readonly IAutoMovieConstructionCurve[] = [
      { id: "c0", part: "p", kind: "section", points: [0, 0, 0, 1, 0, 0], closed: true, flagged: false },
      { id: "c1", part: "p", kind: "guide", points: [0, 0, 0, 0, 1, 0], closed: false, flagged: true },
      { id: "c2", part: "p", kind: "axis", points: [0, 0, 0, 0, 0, 1], closed: false, flagged: false },
    ];
    assert.deepEqual(
      AutoMovieGeometryConstruction.markConstructionCurves(curves, "partA")
        .map(({ path, kind, color, flagged, shape }) => [path, kind, color, flagged, shape]),
      [
        ["partA/c0", "curve/section", 0x59a0f4, false, { type: "polyline", points: curves[0]!.points, closed: true }],
        ["partA/c1", "curve/guide", 0x59cb89, true, { type: "polyline", points: curves[1]!.points, closed: false }],
        ["partA/c2", "curve/axis", 0x00e5ff, false, { type: "polyline", points: curves[2]!.points, closed: false }],
      ],
    );
    assert.equal(AutoMovieGeometryConstruction.markConstructionCurves(curves.slice(0, 1), "")[0]!.path, "c0");
  });
});
