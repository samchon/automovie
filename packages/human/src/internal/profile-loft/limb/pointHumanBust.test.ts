import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pointHumanBust } from "./pointHumanBust";

/** A circle seen from a point beside and behind its middle, so its foremost point stands as far aside as the middle does. */
const circle = (aside: number, behind: number, radius: number): number[] => Array.from({ length: 360 }, (_, degree) => {
  const turn: number = degree * Math.PI / 180;
  const along: number = aside * AutoMovieGeometryMath.cos(turn) + behind * AutoMovieGeometryMath.sin(turn);
  const off: number = behind * AutoMovieGeometryMath.cos(turn) - aside * AutoMovieGeometryMath.sin(turn);
  return along + Math.sqrt(radius * radius - off * off);
});

test.each([[30, 20], [47.3, 10], [12, 35]])("the bust point stands where the skin is foremost, %s beside the median", (aside, behind): void => {
  const read: number = pointHumanBust(circle(aside, behind, 60));
  assert.ok(Math.abs(read - aside) < 0.05, `${read} for ${aside}`);
});

test("a chest that is foremost on the median has its point there", (): void => {
  assert.ok(Math.abs(pointHumanBust(circle(0, 0, 100))) < 0.05);
});
