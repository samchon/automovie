import assert from "node:assert/strict";

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { prepareHumanHeadLookup } from "./prepareHumanHeadLookup";

test("the oblique nasal support uses the same frontal net and returns a point on the measured cheek", () => {
  let calls = 0;
  const skin = (place: number, turn: number): AutoMovieVector3Tuple => {
    ++calls;
    const x = 1.25 * (90 - turn);
    const height = 100 * (place - 1.9);
    return [x, 1500 + height, 130 - 0.025 * x * x + 0.002 * height * height];
  };
  const lookup = prepareHumanHeadLookup(skin, "front");
  const support = lookup.nasalSupport([0, 1500, 130], 0.6, 0.8);
  assert.equal(calls, 0);
  lookup.at(0, 1500);
  const before = calls;
  for (const [place, turn] of [[1.83, 90], [1.95, 89], [2.02, 81], [2.13, 72]] as const) {
    const [x, y, z] = skin(place, turn);
    const actual = support(x, 0.6 * (z - 130) - 0.8 * (y - 1500));
    assert.ok(actual !== undefined);
    assert.ok(Math.abs(actual - (0.6 * (y - 1500) + 0.8 * (z - 130))) < 1e-3);
  }
  // One additional midline column and the local corrections, never
  // a second evaluation of all 40 by 23 chart samples.
  assert.ok(calls - before <= 40 + 4 * (1 + 5 * 3));
  assert.equal(support(200, 0), undefined);
});

test.each([8, 16])("resolve %i curved forehead sites with one surface step per cell", (count) => {
  for (const radius of [55, 85]) {
    let reads = 0;
    const lookup = prepareHumanHeadLookup((place, turn) => {
      ++reads;
      const latitude = (place - 1.9) * 1.1;
      const parallel = radius * AutoMovieGeometryMath.cos(latitude);
      return [parallel * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), radius * AutoMovieGeometryMath.sin(latitude), parallel * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn))];
    }, "front");
    assert.equal(reads, 0);
    lookup.at(radius, 0);
    const prepared = reads;
    // Forty rings of 23 samples, then one difference on each axis at the edge.
    assert.ok(prepared <= 40 * 23 + 2, String(prepared));
    // Four columns on each successive ring, one degree from each grid point.
    // The sphere gives both the final depth and the outward normal independently.
    let peak = 0;
    for (let i = 0; i < count; ++i) {
      const y = radius * AutoMovieGeometryMath.sin(0.044 * Math.floor(i / 4));
      const x = Math.sqrt(radius * radius - y * y) * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(61 + 4 * (i % 4)));
      const z = Math.sqrt(radius * radius - x * x - y * y);
      const depth = lookup.at(x, y);
      const [dx, dy] = lookup.slope(x, y);
      assert.ok(humanApproximation.position([x, y, depth], [x, y, z], radius));
      assert.ok(humanApproximation.direction([-dx, -dy, 1], [x, y, z]));
      peak = Math.max(peak, Math.abs(depth - z));
    }
    // Keep the skin's independent submillimetre requirement as well.
    assert.ok(peak > 0 && peak < 1e-3, `${peak} mm`);
    // Two differences at each end and one new point on the skin.
    assert.ok(reads - prepared <= 5 * count, JSON.stringify({ radius, count, prepared, reads, peak }));
  }
});

test("a grazing ray stops at the silhouette and returns to the front surface on re-entry", (): void => {
  const radius: number = 85;
  const lookup = prepareHumanHeadLookup((place, turn) => {
    const angle: number = turn * Math.PI / 180;
    return [radius * Math.cos(angle), 100 * (place - 1.9), radius * Math.sin(angle)];
  }, "front");
  // The ray just outside the cylinder has no root. Its nearest point
  // lies on the silhouette. Inside, use the positive root of the circle.
  for (const x of [radius + 0.03, radius - 0.0001, radius, radius - 0.0001, radius + 0.03]) {
    const expected: number = Math.sqrt(Math.max(0, (radius - x) * (radius + x)));
    const actual: number = lookup.at(x, 0);
    assert.ok(Math.abs(actual - expected) < 1e-3, `x=${x}, depth ${actual} vs ${expected} mm`);
  }
});

test("a look at a round skin stops where its miss is no longer read", () => {
  let reads = 0;
  // A ball of 85 mm, as round as a head, with its place up the side and its direction round the axis.
  const { at: lookup, slope } = prepareHumanHeadLookup((place, turn): AutoMovieVector3Tuple => {
    ++reads;
    const [up, round] = [(place - 1.9) * 1.1, AutoMovieGeometryMath.radians(turn)];
    return [85 * AutoMovieGeometryMath.cos(up) * AutoMovieGeometryMath.cos(round), 85 * AutoMovieGeometryMath.sin(up), 85 * AutoMovieGeometryMath.cos(up) * AutoMovieGeometryMath.sin(round)];
  }, "front");
  lookup(20, 10);
  const spent: number[] = [];
  const slopeSpent: number[] = [];
  for (const left of [8, 21, 34, 47]) for (const up of [-31, -12, 9, 27]) {
    const before = reads;
    const ahead = lookup(left, up);
    spent.push(reads - before);
    // A hundredth of what is seen of the skin.
    const exact = Math.sqrt(85 * 85 - left * left - up * up);
    assert.ok(Math.abs(ahead - exact) < 1e-3, `${left} ${up}: ${ahead}`);
    const beforeSlope = reads;
    const [dzdx, dzdy] = slope(left, up);
    slopeSpent.push(reads - beforeSlope);
    // A single lookup plus local tangent reads the Jacobian directly instead of four separate lookups.
    assert.ok(Math.abs(dzdx - (-left / exact)) < 0.005, `${left} ${up}: dzdx=${dzdx}`);
    assert.ok(Math.abs(dzdy - (-up / exact)) < 0.005, `${left} ${up}: dzdy=${dzdy}`);
  }
  // Two differences at a new node, and two or three steps.
  assert.ok(spent.every((count) => count <= 5), spent.join(" "));
  assert.ok(slopeSpent.every((count) => count <= 7), slopeSpent.join(" "));
});

test.each(["front", "side"] as const)("the %s lookup shares only the initial tangent at each occupied node", (view) => {
  let reads = 0;
  const prepare = (offset: number) => prepareHumanHeadLookup((p, turn): AutoMovieVector3Tuple => {
    ++reads;
    const up = 100 * p;
    const depth = offset + up + 2 * turn;
    return view === "front" ? [up, turn, depth] : [depth, up, turn];
  }, view).at;
  const lookup = prepare(0);
  const shifted = prepare(10);
  assert.equal(reads, 0);
  const origin = view === "front" ? 110 : 100;
  const read = (turn: number) => lookup(origin + 0.5, turn);
  const first = read(0.5);
  assert.ok(Math.abs(first - origin - 1.5) < 1e-9);
  for (const visits of [8, 16]) {
    const start: number = reads;
    for (let i = 0; i < visits; ++i) {
      const turn = (i % 2 ? 1 : -1) * (i + 1) / visits;
      assert.ok(Math.abs(read(turn) - origin - 0.5 - 2 * turn) < 1e-9);
    }
    // A plane takes one step from the original tangent, even when
    // the previous target lay on the other side of the node.
    assert.equal(reads - start, visits);
  }
  const before = reads;
  assert.ok(Math.abs(read(4.5) - origin - 9.5) < 1e-9);
  assert.equal(reads - before, 3); // Two differences and one step at a new node.
  assert.ok(Math.abs(shifted(origin + 0.5, 0.5) - first - 10) < 1e-9);
  const again = reads;
  assert.equal(read(0.5), first);
  assert.equal(reads - again, 1);
});

test.each([8, 16])("Index head samples once and reuse the last inverse at a fixed target — the tangent at each of %i just located points needs only its two differences", (count) => {
  let reads = 0;
  const lookup = prepareHumanHeadLookup((p, turn): AutoMovieVector3Tuple => {
    ++reads;
    return [100 * p, turn, 100 * p + 2 * turn];
  }, "front");
  assert.equal(reads, 0);
  let slopes = 0;
  let repeated = 0;
  for (let i = 0; i < count; ++i) {
    const y = 4 * i + 0.25;
    const first = lookup.at(112, y);
    assert.ok(Math.abs(first - (112 + 2 * y)) < 0.001);
    const before = reads;
    const [dx, dy] = lookup.slope(112, y);
    slopes += reads - before;
    assert.ok(Math.abs(dx - 1) < 0.001 && Math.abs(dy - 2) < 0.001);
    const after = reads;
    assert.equal(lookup.at(112, y), first);
    repeated += reads - after;
  }
  assert.ok(slopes <= 2 * count && repeated === 0, JSON.stringify({ slopes, repeated }));
});

test.each([8, 16])("Index head samples once and reuse the last inverse at a fixed target — depth at %i exact nodes has no slope cost until a tangent is requested", (count) => {
  let reads = 0;
  const lookup = prepareHumanHeadLookup((p, turn) => {
    ++reads;
    return [p, turn, p + turn];
  }, "front");
  const origin = 1.1;
  lookup.at(origin, 0);
  const cold = reads;
  for (let i = 1; i <= count; ++i)
    assert.equal(lookup.at(origin, 4 * i), origin + 4 * i);
  const depth = reads - cold;
  const before = reads;
  const slope = lookup.slope(origin, 4 * count);
  assert.ok(slope.every((v) => Math.abs(v - 1) < 0.001));
  assert.ok(reads - before <= 2);
  const after = reads;
  assert.deepEqual(lookup.slope(origin, 4 * count), slope);
  assert.ok(depth === 0 && reads === after, JSON.stringify({ depth, repeated: reads - after }));
});
