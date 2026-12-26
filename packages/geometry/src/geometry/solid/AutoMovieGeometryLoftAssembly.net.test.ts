import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryLoftAssembly as Assembly } from "./AutoMovieGeometryLoftAssembly";

const { cos, sin } = AutoMovieGeometryMath;

/** A plane that is not the one at x = 0, and does not pass through the origin. */
const LEVEL: Assembly.IPlane = { point: [5, -7, 2], normal: [0, 0, 3] };

/** A ball of so many sketches, whose places on the scale from pole to pole do not depend on their number. */
const ball = ([x, y, z]: AutoMovieVector3Tuple, radius: number, count: number): Assembly.ISketch => {
  const places: number[] = Array.from({ length: count }, (_, i) => (i + 1) / (count + 1));
  return {
    detail: 1.5, places, start: [x, y - radius, z], end: [x, y + radius, z],
    rows: places.map((share) => Array.from({ length: 16 }, (_, j): AutoMovieVector3Tuple => {
      const wide: number = radius * sin(Math.PI * share);
      return [x + wide * cos(Math.PI * j / 8), y - radius * cos(Math.PI * share), z + wide * sin(Math.PI * j / 8)];
    })),
  };
};

/** A ball and its reflection across the plane, joined. */
const twins = (depth: number, radius: number, count: number): Assembly.INode => {
  const sketch: Assembly.ISketch = ball([1, 3, 2 + depth], radius, count);
  return { type: "union", radius: 1, children: [
    { type: "part", name: "front", sketch }, { type: "part", name: "back", sketch, places: [Assembly.reflection(LEVEL)] },
  ] };
};

test("a net is carried to parts of another size with another number of sketches, across a plane anywhere", () => {
  const { net } = Assembly.prepareNet(twins(6, 10, 7), LEVEL);
  const [depth, radius] = [7, 12];
  const { positions: p, normals: n, lost } = Assembly.carry(net, twins(depth, radius, 11), LEVEL);
  assert.deepEqual(lost, []);
  const half: number = p.length / 2;
  let seen: number = 0;
  for (let i: number = 0; i < half; i += 3) {
    // The other half is the reflection up to the rounding of the way to the plane and back.
    assert.ok(Math.abs(p[half + i]! - p[i]!) <= 1e-12);
    assert.ok(Math.abs(p[half + i + 2]! + p[i + 2]! - 4) <= 1e-12);
    assert.ok(Math.abs(n[half + i + 2]! + n[i + 2]!) <= 1e-12);
    // Away from the join every vertex lies on its ball, and its normal points out of it.
    const side: number = p[i + 2]! > 2 ? 1 : -1;
    const out: AutoMovieVector3Tuple = [p[i]! - 1, p[i + 1]! - 3, p[i + 2]! - 2 - side * depth];
    if (Math.abs(p[i + 2]! - 2) < 2) continue;
    ++seen;
    const far: number = Math.sqrt(out[0] * out[0] + out[1] * out[1] + out[2] * out[2]);
    // Beside the poles a cubic whose end is free lies between the ball and the chord of one step, and elsewhere far closer.
    const step: number = Math.PI / 12;
    assert.ok(Math.abs(far - radius) < radius * step * step / 8, `${far}`);
    assert.ok((out[0] * n[i]! + out[1] * n[i + 1]! + out[2] * n[i + 2]!) / far > 0.99);
  }
  assert.ok(seen > 50);
});

test("the parts that no longer meet are named", () => {
  const { net } = Assembly.prepareNet(twins(6, 10, 7));
  const { lost } = Assembly.carry(net, twins(13, 10, 7));
  assert.ok(lost.length > 0);
  for (const names of lost) assert.deepEqual([...names].sort(), ["back", "front"]);
});
