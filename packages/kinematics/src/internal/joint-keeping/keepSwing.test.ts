import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieRigJointBall, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { knotCurve } from "../least-work/knotCurve";
import { readKnot } from "../least-work/readKnot";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { near } from "../test/trial/near";
import { keepSwing } from "./keepSwing";
import { swingSize } from "./swingSize";

const freedom = { range: { least: -40, most: 40 }, rest: 0 };
const bounds = { x: freedom.range, y: freedom.range };
const ball: IAutoMovieRigJointBall = {
  type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom,
};
/** A border whose pole lies beside the axis, with a corner at each of three rows. */
const measured: IAutoMovieRigJointBall = {
  ...ball,
  border: {
    pole: { x: 0, y: -AutoMovieGeometryMath.cos(0.2), z: AutoMovieGeometryMath.sin(0.2) }, from: { x: 1, y: 0, z: 0 },
    rows: [{ at: 20, most: 45 }, { at: 140, most: 50 }, { at: 250, most: 35 }],
  },
};
const NEAR: number = 0.05;

/** A way through some values, at rest at each of them. */
const way = (...knots: readonly (readonly [second: number, value: number])[]): IAutoMovieStagedCurve =>
  knotCurve("scalar", knots.map(([second, value]) => ({ second, value: [value], rate: [0] })));
const read = (curve: IAutoMovieStagedCurve, second: number): number => evaluateStagedCurve(curve, second, 0)[0]!;
const keep = (of: IAutoMovieRigJointBall, curves: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve], isRead = (_: number): boolean => false) =>
  keepSwing(of, bounds, curves, isRead, NEAR, 1e-6, 1e-4);

test.each([["the ellipses", ball], ["a measured border", measured]] as const)("two numbers that pass %s together rest at it and keep their direction", (_, of) => {
  const curves = [way([0, 0], [0.5, 38], [1, 0]), way([0, 0], [1, 38])] as const;
  const share = (x: number, y: number): number => AutoMovieGeometryRigRoomOperations.swingOf(of, bounds, x, y).share;
  assert.ok(share(38, 19) > 1.03);
  const kept = keep(of, curves);
  assert.ok(kept !== null);
  for (let step: number = 0; step <= 200; ++step) {
    const second: number = step / 200;
    const [x, y] = [read(kept[0], second), read(kept[1], second)];
    assert.ok(share(x, y) <= 1 + (3 * NEAR) / 35, `a share of ${share(x, y)} at ${second} s`);
    near(x * read(curves[1], second), y * read(curves[0], second), 80 * NEAR, `the direction at ${second} s`);
  }
  // Where the swing is far from the border nothing of both ways is another one.
  for (const second of [0, 0.1, 0.95, 1]) for (const slot of [0, 1] as const)
    near(read(kept[slot], second), read(curves[slot], second), 1e-9, `at ${second} s`);
  for (const curve of kept)
    for (let knot: number = 1; knot < curve.times.length - 1; ++knot) {
      const [before, after] = (["left", "right"] as const).map((side) => readKnot(curve, curve.times[knot]!, side).value[0]!);
      near(before!, after!, 1e-9, `no jump at ${curve.times[knot]} s`);
    }
});

test("a swing within its border stays bit for bit, and one that a wish asks for is left to the solve", (): void => {
  assert.equal(keep(ball, [way([0, 0], [0.5, 30], [1, 0]), way([0, 0], [1, 30])]), null);
  assert.equal(keep(ball, [way([0, 0], [0.5, 38], [1, 0]), way([0, 0], [1, 38])], () => true), null);
});

test("the swing towards an offset pole measures the far edge even before it reaches the pole", () => {
  const radians = AutoMovieGeometryMath.radians(12);
  const range = { least: -80, most: 80 };
  const cone: IAutoMovieRigJointBall = {
    ...ball, x: { range, rest: 0 }, y: { range, rest: 0 },
    border: {
      pole: { x: 0, y: -AutoMovieGeometryMath.cos(radians), z: AutoMovieGeometryMath.sin(radians) },
      from: ball.side, rows: [{ at: 0, most: 40 }],
    },
  };
  const limits = { x: range, y: range };
  for (const edge of [-52, 28]) {
    for (const distance of [1e-6, 6, 12, 24, 60]) {
      const x = Math.sign(edge) * distance;
      const { size, slope } = swingSize(cone, limits, x, 0);
      near(size, x / edge, 1e-9, "fraction of the way to the edge");
      near(slope.x, 1 / edge, 1e-9, "change per degree");
      near(slope.y, 0, 1e-9, "change across the swing");
    }
    const curves = [way([0, 0], [0.5, Math.sign(edge) * 60], [1, 0]), way([0, 0], [1, 0])] as const;
    const kept = keepSwing(cone, limits, curves, () => false, NEAR, 1e-6, 1e-4);
    assert.ok(kept);
    near(read(kept[0], 0.5), edge, NEAR, "the actual stop");
    near(readKnot(kept[0], 0.5, "left").rate[0]!, 0, 1e-8, "at rest");
    for (let i = 0; i <= 200; ++i) {
      const x = read(kept[0], i / 200);
      assert.ok(AutoMovieGeometryRigRoomOperations.swingOf(cone, limits, x, 0).share <= 1 + NEAR / 40);
    }
    assert.equal(keepSwing(cone, limits, curves, () => true, NEAR, 1e-6, 1e-4), null);
  }

  // Count swingOf evaluations (via border.rows getter) across offset-pole rays:
  // safeguarded bracketed Newton with caller-derived tolerances converges in <= 6 reads on the
  // offset-pole cone (vs 16 under Illinois at 1e-8 deg or 41 under bisection) and strictly fewer
  // reads than a near-machine-precision 1e-12 control on a curved offset-pole border.
  const countReads = (target: IAutoMovieRigJointBall) => {
    let swingReads = 0;
    const baseRows = target.border!.rows;
    const tracked: IAutoMovieRigJointBall = {
      ...target,
      border: {
        ...target.border!,
        get rows() {
          ++swingReads;
          return baseRows;
        },
      },
    };
    return { tracked, reads: () => swingReads, reset: () => { swingReads = 0; } };
  };
  const coneCounter = countReads(cone);
  for (const x of [6, -12, 60]) {
    coneCounter.reset();
    const { size, slope } = swingSize(coneCounter.tracked, limits, x, 0, {
      angle: NEAR * 0.01,
      share: 1e-7,
    });
    const edge = x > 0 ? 28 : -52;
    near(size, x / edge, 1e-9, `counted size at x=${x}`);
    near(slope.x, 1 / edge, 1e-9, `counted slope at x=${x}`);
    assert.ok(coneCounter.reads() <= 6, `expected <= 6 swingOf reads on offset-pole ray x=${x}, got ${coneCounter.reads()}`);
  }

  // Independent 60-step pure bisection border oracle calling ONLY swingOf (never swingSize).
  const independentBorderSize = (
    target: IAutoMovieRigJointBall,
    box: typeof bounds,
    x: number,
    y: number,
  ): number => {
    const dist = AutoMovieGeometryMath.hypot(x, y);
    if (dist === 0) return 0;
    const dx = x / dist;
    const dy = y / dist;
    let low = 0;
    let high = 180;
    for (let iter = 0; iter < 60; ++iter) {
      const mid = 0.5 * (low + high);
      if (AutoMovieGeometryRigRoomOperations.swingOf(target, box, mid * dx, mid * dy).share <= 1)
        low = mid;
      else high = mid;
    }
    return dist / (0.5 * (low + high));
  };

  // Curved offset-pole border (measured): pass real below, at-policy, exact-boundary, and
  // above-policy candidates through ONE shared measurement function backed by AutoMovieGeometryTolerance.
  const rotZDeg = (deg: number) => {
    const half = AutoMovieGeometryMath.radians(deg) / 2;
    return { x: 0, y: 0, z: AutoMovieGeometryMath.sin(half), w: AutoMovieGeometryMath.cos(half) };
  };
  const measureSwingPolicy = (
    dist: number,
    candSize: number,
    exactSize: number,
  ): { readonly degErr: number; readonly relSizeErr: number; readonly passes: boolean } => {
    const exactEdge = dist / exactSize;
    const candEdge = dist / candSize;
    const candQ = rotZDeg(candEdge);
    const exactQ = rotZDeg(exactEdge);
    const degErr = AutoMovieGeometryTolerance.rotationErrorDegrees(candQ, exactQ);
    const relSizeErr = Math.abs(candSize - exactSize) / Math.abs(exactSize);
    return {
      degErr,
      relSizeErr,
      passes:
        AutoMovieGeometryTolerance.withinRotation(candQ, exactQ) &&
        AutoMovieGeometryTolerance.withinSize(candSize, exactSize),
    };
  };
  const curvedCounter = countReads(measured);
  let derivedTotal = 0;
  let policyTotal = 0;
  let tightTotal = 0;
  let policyNonzero = false;
  let coarseFailed = false;
  for (const [x, y] of [[4, 1], [6, -2], [-5, 4], [10, 3]] as const) {
    const exactSize = independentBorderSize(measured, bounds, x, y);
    curvedCounter.reset();
    const tight = swingSize(curvedCounter.tracked, bounds, x, y, {
      angle: 1e-12,
      share: 1e-12,
    });
    tightTotal += curvedCounter.reads();
    curvedCounter.reset();
    const derived = swingSize(curvedCounter.tracked, bounds, x, y, {
      angle: NEAR * 0.1,
      share: 1e-7,
    });
    derivedTotal += curvedCounter.reads();
    curvedCounter.reset();
    const policy = swingSize(curvedCounter.tracked, bounds, x, y, {
      angle: 0.5,
      share: 0.005,
    });
    policyTotal += curvedCounter.reads();
    const dist = AutoMovieGeometryMath.hypot(x, y);
    const belowCheck = measureSwingPolicy(dist, derived.size, exactSize);
    assert.equal(belowCheck.passes, true);
    assert.ok(
      belowCheck.degErr <= NEAR * 0.1,
      `border angle error ${belowCheck.degErr} > ${NEAR * 0.1}`,
    );
    assert.ok(
      Math.abs(derived.size - exactSize) <= 1e-7 * Math.max(1, exactSize),
      `share error ${Math.abs(derived.size - exactSize)} exceeds border guard`,
    );
    const policyCheck = measureSwingPolicy(dist, policy.size, exactSize);
    if (policyCheck.degErr > 0 || policyCheck.relSizeErr > 0) policyNonzero = true;
    assert.equal(
      policyCheck.passes,
      true,
      `policy failed: degErr=${policyCheck.degErr}, relSizeErr=${policyCheck.relSizeErr}`,
    );
    // Tight control agrees with independent bisection oracle to < 1e-11 deg.
    assert.ok(measureSwingPolicy(dist, tight.size, exactSize).degErr < 1e-11);

    // Exact boundary (inclusive <=) and just-above discriminating checks through the same evaluator:
    const exactEdge = dist / exactSize;
    const atHalfPercent = measureSwingPolicy(dist, exactSize * 1.005, exactSize);
    assert.equal(atHalfPercent.passes, true, "exact 0.5% size boundary must pass inclusively");
    const overHalfPercent = measureSwingPolicy(dist, exactSize * 1.0051, exactSize);
    assert.equal(overHalfPercent.passes, false, "0.51% size error must fail");
    const overHalfDeg = measureSwingPolicy(dist, dist / (exactEdge + 0.51), exactSize);
    assert.equal(overHalfDeg.passes, false, "0.51 deg rotation error must fail");

    // Real over-budget swingSize call (10 deg / 20% budget) evaluated through the same check:
    const coarse = swingSize(curvedCounter.tracked, bounds, x, y, {
      angle: 10,
      share: 0.2,
    });
    if (!measureSwingPolicy(dist, coarse.size, exactSize).passes) coarseFailed = true;
  }
  // Exact 0.5 deg inclusive rotation boundary (128*128.5 / 128 = 128.5 exact, |128-128.5|/128.5 < 0.005)
  // and just-above 0.501 deg rejection through the same shared comparator:
  assert.equal(
    measureSwingPolicy(128 * 128.5, 128, 128.5).passes,
    true,
    "exact 0.5 deg rotation boundary must pass inclusively",
  );
  assert.equal(
    measureSwingPolicy(128 * 128.501, 128, 128.501).passes,
    false,
    "0.501 deg rotation error must fail",
  );
  assert.ok(policyNonzero, "policy-budget swingSize must exhibit nonzero approximation");
  assert.ok(coarseFailed, "real over-budget swingSize candidate must fail the shared policy gate");
  assert.ok(
    derivedTotal < tightTotal,
    `expected caller-derived budget (${derivedTotal}) < 1e-12 (${tightTotal})`,
  );
  assert.ok(
    policyTotal <= derivedTotal && policyTotal < tightTotal,
    `expected 0.5 deg / 0.5% budget (${policyTotal}) <= derived (${derivedTotal}) < 1e-12 (${tightTotal})`,
  );

  // End-to-end keepSwing test on actual kept pair [kept[0], kept[1]] at caller hard-border guard slack=1e-6:
  // compare withheld interior points against the independent bisection border (not swingSize).
  const pairCurves = [way([0, 0], [0.5, 38], [1, 0]), way([0, 0], [1, 38])] as const;
  const runKeptPair = (nearDeg: number) => {
    curvedCounter.reset();
    const kept = keepSwing(curvedCounter.tracked, bounds, pairCurves, () => false, nearDeg, 1e-6, 1e-4);
    assert.ok(kept !== null);
    const reads = curvedCounter.reads();
    const knots = kept[0].times.length + kept[1].times.length;
    let maxDegOverBorder = 0;
    let maxShare = 0;
    let maxDiffFromTight = 0;
    for (let step = 1; step < 97; ++step) {
      const s = step / 97;
      const x = read(kept[0], s);
      const y = read(kept[1], s);
      const exactSz = independentBorderSize(measured, bounds, x, y);
      const share = AutoMovieGeometryRigRoomOperations.swingOf(measured, bounds, x, y).share;
      if (share > maxShare) maxShare = share;
      if (exactSz > 1) {
        const dist = AutoMovieGeometryMath.hypot(x, y);
        const edge = dist / exactSz;
        const overDeg = dist - edge;
        if (overDeg > maxDegOverBorder) maxDegOverBorder = overDeg;
      }
      // Also compare against exact clamped projection of input curve onto the independent border.
      const inX = read(pairCurves[0], s);
      const inY = read(pairCurves[1], s);
      const inSz = independentBorderSize(measured, bounds, inX, inY);
      if (inSz > 1) {
        const refX = inX / inSz;
        const refY = inY / inSz;
        maxDiffFromTight = Math.max(maxDiffFromTight, AutoMovieGeometryMath.hypot(x - refX, y - refY));
      }
    }
    return { reads, knots, maxDegOverBorder, maxShare, maxDiffFromTight };
  };
  const keptTight = runKeptPair(0.01);
  const keptPolicy = runKeptPair(0.5);
  assert.ok(keptTight.maxDegOverBorder <= 0.05, `tight over-border ${keptTight.maxDegOverBorder}`);
  assert.ok(keptPolicy.maxDegOverBorder <= 0.5, `policy over-border ${keptPolicy.maxDegOverBorder} > 0.5 deg`);
  assert.ok(keptPolicy.maxShare <= 1 + (3 * 0.5) / 35, `policy share ${keptPolicy.maxShare}`);
  assert.ok(keptPolicy.maxDiffFromTight > keptTight.maxDiffFromTight, "policy keepSwing uses actual budget");
  assert.ok(
    keptPolicy.reads < keptTight.reads && keptPolicy.knots < keptTight.knots,
    `expected policy keepSwing (${JSON.stringify(keptPolicy)}) to use less work than tight (${JSON.stringify(keptTight)})`,
  );

  // Positive control: a no-crossing offset-pole border preserves the direct swingOf reading.
  const wideCone: IAutoMovieRigJointBall = {
    ...cone,
    border: { ...cone.border!, rows: [{ at: 0, most: 200 }] },
  };
  const direct = AutoMovieGeometryRigRoomOperations.swingOf(wideCone, limits, 6, 0);
  const noCross = swingSize(wideCone, limits, 6, 0);
  near(noCross.size, direct.share, 1e-12, "no-crossing preserves share");
});
