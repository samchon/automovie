import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieResolvedCamera, IAutoMovieShotEasing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { frameInputs } from "./frameInputs";
import { prepareFocus } from "./prepareFocus";
import { prepareShotEasing } from "./prepareShotEasing";
import { prepareShotEasingWith } from "./prepareShotEasingWith";

const camera: IAutoMovieResolvedCamera = { position: { x: 0, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const inputs: ReturnType<typeof frameInputs> = {
  paths: new Map(),
  regions: new Map(),
  environmentTargets: new Map(),
  frames: new Map(),
};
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
      // Policy bound: <= 1e-3 easing share guarantees <= 0.1% position/focus/size
      // traverse (inside 0.5%) and <= 0.18 deg over a full 180 deg rotation (inside 0.5 deg).
      const shareErr: number = Math.abs(actual - expected);
      assert.ok(
        shareErr <= 1e-3,
        `curve=${JSON.stringify(curve)} u=${u} share=${share} actual=${actual} expected=${expected} err=${shareErr}`,
      );
      assert.ok(shareErr * 100 <= 0.5, `traverse error ${shareErr * 100}% > 0.5%`);
      assert.ok(shareErr * 180 <= 0.5, `180 deg turn error ${shareErr * 180} deg > 0.5 deg`);
    }
  }

  // Certified polish skip & priority-order 1-cos Viète work-count controls (#8653):
  // 1. Near-quadratic curve skips Newton polish (0 polish steps) with tiny nonzero error (~5e-9 <= 1e-3).
  {
    const nearQuad = { x1: 0.5, y1: 0.1, x2: 0.5 + 1 / 3 + 1e-8, y2: 0.9 };
    let polishSteps: number = 0;
    const ease = prepareShotEasingWith(nearQuad, {
      ...AutoMovieGeometryMath,
      onPolish: () => {
        ++polishSteps;
      },
    })!;
    const share: number = evalAxis(0.5, nearQuad.x1, nearQuad.x2);
    const actual: number = ease(share);
    const expected: number = evalAxis(0.5, nearQuad.y1, nearQuad.y2);
    const err: number = Math.abs(actual - expected);
    assert.equal(polishSteps, 0, `near-quadratic should skip Newton polish, got ${polishSteps}`);
    assert.ok(err > 0 && err <= 1e-3, `near-quadratic nonzero certified error=${err}`);
  }

  // 2. Three-real-root Viète curve evaluates 1 cos per sample (vs 3 cos in un-prioritized evaluation)
  //    and 0 polish steps at N=8 and 2N=16 samples.
  for (const sampleCount of [8, 16]) {
    let cosCalls: number = 0;
    let polishSteps: number = 0;
    const vieteCurve = { x1: 0, y1: 0.8, x2: 1, y2: 0.2 };
    const ease = prepareShotEasingWith(vieteCurve, {
      acos: AutoMovieGeometryMath.acos,
      cos(x: number): number {
        ++cosCalls;
        return AutoMovieGeometryMath.cos(x);
      },
      pow: AutoMovieGeometryMath.pow,
      clamp: AutoMovieGeometryMath.clamp,
      onPolish: () => {
        ++polishSteps;
      },
    })!;
    for (let i: number = 1; i <= sampleCount; ++i) {
      const u: number = i / (sampleCount + 1);
      const actual: number = ease(evalAxis(u, vieteCurve.x1, vieteCurve.x2));
      const expected: number = evalAxis(u, vieteCurve.y1, vieteCurve.y2);
      assert.ok(Math.abs(actual - expected) <= 1e-3);
    }
    assert.equal(cosCalls, sampleCount, `expected 1 cos/sample (${sampleCount}), got ${cosCalls} (old 3-cos=${3 * sampleCount})`);
    assert.equal(polishSteps, 0, `expected 0 polish steps on Viète branch, got ${polishSteps}`);
  }

  // 3. Flat inflection (1, 0) near u=0.5 where B_x'(0.5)=0 stays within 0.5% / 0.5 deg across the cusp.
  {
    const flatCurve = { x1: 1, y1: 0, x2: 0, y2: 1 };
    const ease = prepareShotEasing(flatCurve)!;
    for (const du of [-0.05, -0.01, -1e-4, 0, 1e-4, 0.01, 0.05]) {
      const u: number = 0.5 + du;
      const actual: number = ease(evalAxis(u, flatCurve.x1, flatCurve.x2));
      const expected: number = evalAxis(u, flatCurve.y1, flatCurve.y2);
      const err: number = Math.abs(actual - expected);
      assert.ok(err * 100 <= 0.5, `flat inflection du=${du} err=${err}`);
      assert.ok(err * 180 <= 0.5, `flat inflection du=${du} rotErr=${err * 180} deg`);
    }
  }

  // Positive control: changing a control point moves the eased value.
  const base = prepareShotEasing({ x1: 0.42, y1: 0, x2: 0.58, y2: 1 })!;
  const shifted = prepareShotEasing({ x1: 0.1, y1: 0.6, x2: 0.58, y2: 1 })!;
  assert.ok(Math.abs(base(0.25) - shifted(0.25)) > 0.1);
});
