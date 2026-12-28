import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftSolid } from "../loft-solid/readLoftSolid";
import type { ILoftChart } from "./ILoftChart";
import { cellOnLoft } from "./cellOnLoft";
import { placeOnLoft } from "./placeOnLoft";
import { prepareLoftChart } from "./prepareLoftChart";
import { walkOnLoft } from "./walkOnLoft";

const { cos, sin } = AutoMovieGeometryMath;

/** A ball of radius 10 with its tips on the y axis. */
const BALL: ILoftChart = prepareLoftChart(prepareLoftSolid({
  detail: 2, start: [0, -10, 0], end: [0, 10, 0],
  rows: [1, 2, 3, 4, 5].map((i) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple => {
    const wide: number = 10 * sin(Math.PI * i / 6);
    return [wide * cos(Math.PI * j / 6), -10 * cos(Math.PI * i / 6), wide * sin(Math.PI * j / 6)];
  })),
}));

/** A cup with a thin wall, whose skin turns back at the rim. The row on the rim takes its direction from the longer way inside. */
const CUP: ILoftChart = prepareLoftChart(prepareLoftSolid({
  detail: 1, start: [0, 0, 0], end: [0, 3, 0],
  rows: [[4, 0], [5, 1], [5, 9], [5, 10], [4.8, 6], [4.8, 3.2]].map(([wide, y]) => Array.from({ length: 12 }, (_, j): AutoMovieVector3Tuple =>
    [wide! * cos(Math.PI * j / 6), y!, wide! * sin(Math.PI * j / 6)])),
}));

test("a point beside a rim lies outside, whichever way the normal of the rim leans", () => {
  const start: number = placeOnLoft(CUP, 4, 0).cell;
  let leaning: number = 0;
  const points: readonly AutoMovieVector3Tuple[] = [[7, 12, 0.3], [5.5, 10.2, 0.1], [3, 11, 0.2], [4.9, 13, 0.4], [6, 10, 1.5]];
  for (const point of points) {
    const walked = walkOnLoft(CUP, start, ...point);
    const searched = readLoftSolid({ solid: CUP.solid, root: 0 }, ...point)!;
    assert.ok(walked.distance > 0, `${point.join(", ")}: ${walked.distance}`);
    assert.ok(Math.abs(walked.distance - searched.distance) < 1e-9, `${point.join(", ")}: ${walked.distance} instead of ${searched.distance}`);
    if (walked.normal.reduce((sum, n, a) => sum + n * (point[a]! - walked.at[a]!), 0) < 0) ++leaning;
  }
  assert.ok(leaning > 0, "no normal of the rim leans away from its point, so the case tells nothing");
  // Within the wall.
  assert.ok(walkOnLoft(CUP, start, 4.9, 8, 0).distance < 0);
});

test("a walk over a tip and round a ball ends at the place that a search finds", () => {
  const start: number = placeOnLoft(BALL, 4.5, 0).cell;
  const points: readonly AutoMovieVector3Tuple[] = [[-1.5, 11, 0.4], [-4, 10, -3], [-9, 6, 2], [0.3, 12, -2], [-2, -11, 1]];
  for (const point of points) {
    const walked = walkOnLoft(BALL, start, ...point);
    const searched = readLoftSolid({ solid: BALL.solid, root: 0 }, ...point)!;
    assert.ok(Math.abs(walked.distance - searched.distance) < 1e-9, `${point.join(", ")}: ${walked.distance} instead of ${searched.distance}`);
  }
});

test("cellOnLoft matches placeOnLoft.cell across tips and interior without reading positions or normals", () => {
  let vertexReads: number = 0;
  const guardedChart: ILoftChart = {
    ...BALL,
    solid: {
      ...BALL.solid,
      get positions(): Float64Array {
        ++vertexReads;
        return BALL.solid.positions;
      },
      get normals(): Float64Array {
        ++vertexReads;
        return BALL.solid.normals;
      },
    },
  };
  for (const station of [-1, -0.5, 0, 1.3, 2.7, 4, 4.5, 5]) {
    for (const turn of [0, 0.17, 0.5, 0.99, 1.25, -0.2]) {
      const cell: number = cellOnLoft(guardedChart, station, turn);
      assert.equal(vertexReads, 0);
      assert.equal(cell, placeOnLoft(BALL, station, turn).cell);
    }
  }
  // Positive control: placeOnLoft does read positions and normals via standOnLoft.
  placeOnLoft(guardedChart, 2.5, 0.3);
  assert.ok(vertexReads > 0);
});
