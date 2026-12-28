import type { IAutoMovieResolvedCamera, IAutoMovieShotEasing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { frameInputs } from "./frameInputs";
import { prepareFocus } from "./prepareFocus";
import { prepareShotEasing } from "./prepareShotEasing";

const camera: IAutoMovieResolvedCamera = { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const inputs: ReturnType<typeof frameInputs> = { paths: new Map(), regions: new Map(), frames: new Map() };
const still = { filmSecond: 0, place: () => null };

test("focus goes from a distance to a point as a depth, by the easing of the key it leaves", (): void => {
  const point = { x: 3, y: 0, z: -4 };
  for (const [easing, middle] of [[undefined, 5], ["easeIn", 3.5], ["step", 2]] as const) {
    const read = prepareFocus({ type: "keys", keys: [
      { seconds: 1, focus: { type: "distance", metres: 2 }, ...(easing === undefined ? {} : { easing }) },
      { seconds: 3, focus: { type: "point", point } },
    ] }, inputs);
    assert.ok(read);
    assert.deepEqual(read(still, camera, 0), { depth: 2, point: null });
    assert.deepEqual(read(still, camera, 2), { depth: middle, point: null });
    // The point lies 8 m ahead of the lens and 3 m aside, which adds no depth.
    assert.deepEqual(read(still, camera, 3), { depth: 8, point });
    assert.deepEqual(read(still, camera, 9), { depth: 8, point });
  }
  const one = prepareFocus({ type: "distance", metres: 2 }, inputs);
  assert.deepEqual(one?.(still, camera, 5), { depth: 2, point: null });
});

test("lens blend interpolates the reciprocal of depth between focus marks", (): void => {
  const read = prepareFocus({
    type: "keys",
    blend: "lens",
    keys: [
      { seconds: 1, focus: { type: "distance", metres: 2 } },
      { seconds: 3, focus: { type: "distance", metres: 6 } },
    ],
  }, inputs);
  assert.ok(read);
  // Halfway between 1/2 and 1/6 is 1/3, so depth is 3 m.
  const middle = read(still, camera, 2);
  assert.ok(middle && Math.abs(middle.depth - 3) < 1e-12 && middle.point === null);
  assert.deepEqual(read(still, camera, 1), { depth: 2, point: null });
  assert.deepEqual(read(still, camera, 3), { depth: 6, point: null });

  // A mark behind the camera cannot be blended by its reciprocal.
  const behind = prepareFocus({
    type: "keys",
    blend: "lens",
    keys: [
      { seconds: 1, focus: { type: "distance", metres: 2 } },
      { seconds: 3, focus: { type: "point", point: { x: 0, y: 0, z: 6 } } },
    ],
  }, inputs);
  assert.ok(behind);
  assert.equal(behind(still, camera, 2), null);
});

test("focus keys that do not increase in time are refused", (): void => {
  const focus = { type: "distance", metres: 2 } as const;
  assert.equal(prepareFocus({ type: "keys", keys: [{ seconds: 1, focus }, { seconds: 1, focus }] }, inputs), null);
  assert.equal(prepareFocus({ type: "keys", keys: [{ seconds: 1, focus }] }, inputs), null);
});

test("every easing starts at its key, ends at the next and never turns back", (): void => {
  const curves: readonly IAutoMovieShotEasing[] = [
    "linear", "easeIn", "easeOut", "easeInOut", "step", { x1: 0.42, y1: 0, x2: 0.58, y2: 1 }, { x1: 1, y1: 0, x2: 0, y2: 1 },
  ];
  for (const curve of curves) {
    const ease = prepareShotEasing(curve);
    assert.ok(ease);
    assert.equal(ease(0), 0);
    assert.equal(ease(1), 1);
    let previous: number = 0;
    for (let i: number = 1; i <= 64; ++i) {
      const value: number = ease(i / 64);
      assert.ok(value >= previous - 1e-15 && value <= 1);
      previous = value;
    }
  }
  // Both controls on the diagonal give the straight line.
  const straight = prepareShotEasing({ x1: 0.25, y1: 0.25, x2: 0.75, y2: 0.75 });
  for (const share of [0.1, 0.5, 0.9]) assert.ok(Math.abs(straight!(share) - share) < 1e-15);
  assert.equal(prepareShotEasing({ x1: 0, y1: -0.1, x2: 1, y2: 1 }), null);
});

test("closed-form cubic Bezier easing matches exact parametric inverse across Cardano, Viète, inflection and near-quadratic branches", (): void => {
  const evalAxis = (u: number, p1: number, p2: number): number =>
    (((1 - 3 * p2 + 3 * p1) * u + (3 * p2 - 6 * p1)) * u + 3 * p1) * u;

  const curves = [
    { x1: 0.42, y1: 0, x2: 0.58, y2: 1 }, // Cardano / Viète standard ease-in-out
    { x1: 1, y1: 0, x2: 0, y2: 1 }, // Inflection point with zero slope at u = 0.5
    { x1: 0, y1: 0.8, x2: 1, y2: 0.2 }, // Three-real-root trigonometric Viète branch
    { x1: 0, y1: 0.1, x2: 1 / 3, y2: 0.9 }, // Exact quadratic ax = 0, bx > 0
    { x1: 2 / 3, y1: 0.2, x2: 1, y2: 0.8 }, // Exact quadratic ax = 0, bx < 0
    { x1: 0.5, y1: 0.1, x2: 0.5 + 1 / 3 + 1e-8, y2: 0.9 }, // Near-quadratic |ax| = 3e-8
    { x1: 1 / 3, y1: 0.9, x2: 2 / 3, y2: 0.1 }, // Linear x-axis ax = bx = 0
  ] as const;

  for (const curve of curves) {
    const ease = prepareShotEasing(curve);
    assert.ok(ease);
    for (const u of [0.01, 0.1, 0.25, 0.45, 0.5, 0.55, 0.75, 0.9, 0.99]) {
      const share: number = evalAxis(u, curve.x1, curve.x2);
      const actual: number = ease(share);
      const expected: number = evalAxis(u, curve.y1, curve.y2);
      assert.ok(
        Math.abs(actual - expected) < 1e-12,
        `curve=${JSON.stringify(curve)} u=${u} share=${share} actual=${actual} expected=${expected}`,
      );
    }
  }

  // Positive control: changing a control point moves the eased value.
  const base = prepareShotEasing({ x1: 0.42, y1: 0, x2: 0.58, y2: 1 })!;
  const shifted = prepareShotEasing({ x1: 0.1, y1: 0.6, x2: 0.58, y2: 1 })!;
  assert.ok(Math.abs(base(0.25) - shifted(0.25)) > 0.1);
});
