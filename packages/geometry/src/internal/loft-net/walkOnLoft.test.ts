import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { prepareLoftSolid } from "../loft-solid/prepareLoftSolid";
import { readLoftSolid } from "../loft-solid/readLoftSolid";
import type { ILoftChart } from "./ILoftChart";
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

test("a walk over a tip and round a ball ends at the place that a search finds", () => {
  const start: number = placeOnLoft(BALL, 4.5, 0).cell;
  const points: readonly AutoMovieVector3Tuple[] = [[-1.5, 11, 0.4], [-4, 10, -3], [-9, 6, 2], [0.3, 12, -2], [-2, -11, 1]];
  for (const point of points) {
    const walked = walkOnLoft(BALL, start, ...point);
    const searched = readLoftSolid({ solid: BALL.solid, root: 0 }, ...point)!;
    assert.ok(Math.abs(walked.distance - searched.distance) < 1e-9, `${point.join(", ")}: ${walked.distance} instead of ${searched.distance}`);
  }
});
