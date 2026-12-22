import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { levelLimbPole } from "./levelLimbPole";

const shoulder: Vector = { x: 0, y: 1.4, z: 0 };
const outward: Vector = { x: 1, y: 0, z: 0 };
const PRECISION: number = 64 * Number.EPSILON;

/** The middle joint of a two-link limb that bends towards a pole. */
function elbow(tip: Vector, upper: number, lower: number, pole: Vector): Vector {
  const axis = V.normalize(V.subtract(tip, shoulder));
  const length = V.distance(tip, shoulder);
  const along = (length * length + upper * upper - lower * lower) / (2 * length);
  const side = V.subtract(pole, shoulder);
  const across = V.normalize(V.addScaled(side, axis, -V.dot(side, axis)));
  return V.addScaled(V.addScaled(shoulder, axis, along), across, Math.sqrt(upper * upper - along * along));
}

test("the elbow of a level reach lies beside the shoulder line at the shoulder's height", () => {
  const wrist = { x: 0, y: 1.4, z: 0.4 };
  const pole = levelLimbPole(shoulder, wrist, 0.25, 0.25, shoulder.y, outward);
  assert.ok(vclose(elbow(wrist, 0.25, 0.25, pole), { x: 0.15, y: 1.4, z: 0.2 }, PRECISION));
});

test("a raised wrist still leaves the upper arm level where the circle meets that height", () => {
  const wrist = { x: 0, y: 1.6, z: 0.2 };
  const middle = elbow(wrist, 0.25, 0.25, levelLimbPole(shoulder, wrist, 0.25, 0.25, shoulder.y, outward));
  assert.ok(nclose(middle.y, shoulder.y, PRECISION));
  assert.ok(middle.x > 0);
});

test("a height beyond the circle takes the nearest point of the circle", () => {
  const wrist = { x: 0, y: 1, z: 0.3 };
  const middle = elbow(wrist, 0.3, 0.3, levelLimbPole(shoulder, wrist, 0.3, 0.3, 3, outward));
  const above = elbow(wrist, 0.3, 0.3, V.add(shoulder, { x: 0, y: 1, z: 0 }));
  assert.ok(vclose(middle, above, PRECISION));
});

test("a vertical line has one height and bends outward", () => {
  const wrist = { x: 0, y: 1, z: 0 };
  const middle = elbow(wrist, 0.25, 0.25, levelLimbPole(shoulder, wrist, 0.25, 0.25, shoulder.y, outward));
  assert.ok(vclose(middle, { x: 0.15, y: 1.2, z: 0 }, PRECISION));
});
