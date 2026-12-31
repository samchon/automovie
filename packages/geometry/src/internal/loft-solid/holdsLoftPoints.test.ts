import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { holdsLoftPoints } from "./holdsLoftPoints";

const { cos, sin } = AutoMovieGeometryMath;

const RADIUS: number = 10;

/** A place at a distance from the middle of the ball, by level and turn. */
const place = (far: number, level: number, turn: number): AutoMovieVector3Tuple =>
  [far * sin(level) * cos(turn), -far * cos(level), far * sin(level) * sin(turn)];

const ball: ILoftSolidSketch = {
  detail: 1, start: [0, -RADIUS, 0], end: [0, RADIUS, 0],
  rows: Array.from({ length: 11 }, (_, i) =>
    Array.from({ length: 16 }, (__, j) => place(RADIUS, Math.PI * (i + 1) / 12, Math.PI * j / 8))),
};

/** The same circles about an axis that lies outside of them. */
const ring: ILoftSolidSketch = {
  detail: 1,
  rows: Array.from({ length: 24 }, (_, i) => Array.from({ length: 16 }, (__, j): AutoMovieVector3Tuple => {
    const far: number = 30 + RADIUS * cos(Math.PI * j / 8);
    return [far * cos(Math.PI * i / 12), RADIUS * sin(Math.PI * j / 8), far * sin(Math.PI * i / 12)];
  })),
};

test("points beside a loft are held up to their distance and no further, from a guess beside the closest place", () => {
  // The cubics leave both shapes by less than a hundredth between their points.
  const [off, slack]: [number, number] = [1, 0.02];
  const beside = (limit: number) => [
    // Between two sketches, on a tip and across the last point of a sketch, each from a guess some way aside.
    { at: place(RADIUS + off, Math.PI * 4.5 / 12, Math.PI * 5.3 / 8), limit, station: 3.8, column: 4.9 },
    { at: place(RADIUS - off, Math.PI * 7.2 / 12, Math.PI * 0.2 / 8), limit, station: 6, column: 15.8 },
    { at: place(RADIUS + off, 0, 0), limit, station: -0.8, column: 3 },
  ];
  assert.equal(holdsLoftPoints(ball, beside(off + slack)), true);
  for (let missed: number = 0; missed < 3; ++missed)
    assert.equal(holdsLoftPoints(ball, beside(off + slack).map((point, i) =>
      i === missed ? { ...point, limit: off - slack } : point)), false);

  // Across the last sketch of a ring, on its outer side.
  const turn: number = Math.PI * 23.6 / 12;
  const at: AutoMovieVector3Tuple = [(40 + off) * cos(turn), 0, (40 + off) * sin(turn)];
  const outer = (limit: number) => [{ at, limit, station: 0.1, column: 15.7 }];
  assert.equal(holdsLoftPoints(ring, outer(off + slack)), true);
  assert.equal(holdsLoftPoints(ring, outer(off - slack)), false);
  assert.equal(holdsLoftPoints(ring, []), true);
});
