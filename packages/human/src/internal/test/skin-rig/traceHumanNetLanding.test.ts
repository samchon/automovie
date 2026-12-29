import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { traceHumanNetLanding } from "./traceHumanNetLanding";

test("a corner separates the interpolated normal, the spread, the projection and the opening", () => {
  const cut = Float64Array.of(1, 1, 0, 3, 4, 0, 2, 5, 0, -1, 1, 0);
  const final = Float64Array.of(2, 4, 2, 3, 4, 0, 2, 5, 0, -2, 4, 2);
  const landing = traceHumanNetLanding({
    view: null, count: 3, heights: Float64Array.of(1, 0, 0),
    parts: ["leg", "trunk"], starts: Uint32Array.of(0, 2, 3, 4), near: Int32Array.of(0, 1, 0, 0),
    crossings: [{
      vertices: [0, 1], meets: true, comes: null, lift: 0.25, holds: [0.75, 1],
      on: [{ part: 0, station: 1, turn: 0 }, { part: 1, station: 1, turn: 0.5 }],
    }],
    places: Float64Array.of(1, 0, 0, 2, 1, 0, 0.5, 1, 2, 0, 1, 0, 3, 0, 1, 0),
  }, cut);
  assert.equal(landing.trace.cut, cut);
  assert.throws(() => landing.read(0, final), /No landing/u);
  // The cut was vertically above the foot. The interpolated normal points to the left.
  landing.trace.land(0, [1, 0, 0], [1, 0, 0], 3, 0, 2, [3, 3, 0], [2, 4, 0], [0, 0, -1]);
  landing.trace.land(1, [3, 4, 0], [0, 0, 1], 0, 0, 0, [3, 4, 0], [3, 4, 0], [0, 0, 1]);
  landing.trace.land(2, [2, 5, 0], [0, 0, 1], 0, 0, 0, [2, 5, 0], [2, 5, 0], [0, 0, 1]);
  assert.throws(() => landing.trace.land(2, [0, 0, 0], [0, 0, 1], 0, 0, 0, [0, 0, 0], [0, 0, 0], [0, 0, 1]),
    /Unexpected landing/u);
  assert.equal(landing.count(), 3);
  const normals = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, -1);
  const { corners, landedDots, positionsOnly, normalsOnly, openedDots } = landing.face([0, 1, 2], final, normals);
  // The first point rises 2 mm, changing the area vector from (0,0,1) to (2,2,1).
  assert.deepEqual(positionsOnly, [-1, 1, 1]);
  assert.deepEqual(normalsOnly, [0, 0, -1]);
  assert.deepEqual(openedDots, [2, 2, -1]);
  // One cross product and one projection of unit axes.
  assert.ok(landedDots.every((dot, i) => nclose(dot, i === 0 ? -1 : 1, 2 * Number.EPSILON)));
  const first = corners[0]!;
  assert.deepEqual(first.neighbours, [{ part: "leg", hold: 0, fold: 2 }, { part: "trunk", hold: 0.5, fold: 1 }]);
  // The two diagonals are each the hypotenuse of a unit square.
  assert.ok(nclose(first.toRestored, Math.SQRT2, 2 * Number.EPSILON));
  assert.ok(nclose(first.toLanded, Math.SQRT2, 2 * Number.EPSILON));
  assert.ok(nclose(first.toRaised, 1, Number.EPSILON));
  assert.ok(nclose(first.toSlid, 3, 3 * Number.EPSILON));
  assert.ok(nclose(first.toOpened, 2, 2 * Number.EPSILON));
  assert.ok(nclose(corners[1]!.toOpened, 0, Number.EPSILON));
  const other = landing.read(3, final);
  assert.deepEqual(other.normal, [-1, 0, 0]);
  assert.deepEqual(other.point, [-2, 4, 0]);
  assert.deepEqual([0, 1, 2].map((axis) => landing.coordinate(3, axis)), [-2, 4, 0]);
  assert.equal(other.independent, 0);
  assert.deepEqual(other.firstCrossing?.holds, [0.75, 1]);
  assert.equal(corners[2]!.firstCrossing, null);
  assert.equal(other.toRestored, first.toRestored);
  assert.equal(other.toOpened, first.toOpened);
});
