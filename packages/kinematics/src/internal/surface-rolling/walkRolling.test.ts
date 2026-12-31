import {
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { drawWheel } from "../test/drawWheel";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { slopeRows } from "./slopeRows";
import { walkRolling } from "./walkRolling";

const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
  rig: drawWheel({ kind: "cylinder", radius: 0.25 }),
}));
const begin = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0);

test("a straight rolling step uses two rate readings and keeps both sides of a break", () => {
  for (const seconds of [1, 2]) {
    let moves = 0;
    let looks = 0;
    const middle = seconds / 2;
    const walked = walkRolling({
      rig, begin, cuts: [0, middle, seconds], slow: 0, ready: true,
      look: (second, side) => {
        ++looks;
        const sign = second < middle || (second === middle && side === "left") ? 1 : -1;
        return {
          root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0), headings: [],
          move: () => {
            ++moves;
            return Float64Array.of(0, 0, 0, 0, 0, 0, 0, sign * 6 * second * second);
          },
        };
      },
    });
    assert.ok(typeof walked !== "string" && !("undecided" in walked));
    // Two steps per smooth piece give three positions for the end slopes.
    const steps = 4;
    assert.equal(moves, 2 * steps);
    assert.equal(looks, 2 * steps + 2);
    assert.deepEqual(walked.stretches.map((one) => one.length), [steps / 2 + 1, steps / 2 + 1]);
    const at = 2 * middle * middle * middle;
    assert.ok(Math.abs(walked.stretches[0]!.at(-1)!.added[0]! - at) < 1e-10);
    assert.ok(Math.abs(walked.state[7]! - (2 * at - 2 * seconds * seconds * seconds)) < 1e-10);
  }
});

test("a retimed accelerating joint takes the same work and keeps its displacement", () => {
  const counts = [0.02, 8, 16].map((duration) => {
    let moves = 0;
    const walked = walkRolling({
      rig, begin, cuts: [0, duration], slow: 0, ready: true,
      turnBudget: { angle: AutoMovieGeometryMath.radians(0.1), distance: 0.001 },
      look: (second) => ({
        root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0), headings: [],
        move: () => {
          ++moves;
          return Float64Array.of(0, 0, 0, 0, 0, 0, 0, 360 * (second / duration) ** 3 / duration);
        },
      }),
    });
    assert.ok(typeof walked !== "string" && !("undecided" in walked));
    assert.ok(Math.abs(walked.state[7]! - 90) <= 0.1, String(walked.state[7]));
    return moves;
  });
  assert.equal(counts[1], counts[2]);
  assert.ok(counts[2]! < 2 * 30 * 8, JSON.stringify(counts));
});

test("a late burst of ten turns shares the same allowance as the preceding turn", () => {
  const walked = walkRolling({
    rig, begin, cuts: [0, 9, 10], ready: true, slow: 0,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.1), distance: 0.001 },
    look: (second, side) => {
      const early = second < 9 || (second === 9 && side === "left");
      const phase = early ? second / 9 : second - 9;
      const rate = (early ? 40 : 3600) * 6 * phase * (1 - phase);
      return {
        root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0), headings: [],
        move: () => Float64Array.of(0, 0, 0, 0, 0, 0, 0, rate),
      };
    },
  });
  assert.ok(typeof walked !== "string" && !("undecided" in walked));
  // The integral of 6u(1-u) over each normalised part is one.
  assert.ok(Math.abs(walked.state[7]! - 3960) <= 0.1, String(walked.state[7]));
});

test("a constant correction has no drift across adjacent representable knots", () => {
  const seconds = [1, 1 + Number.EPSILON, 2];
  assert.deepEqual(slopeRows(seconds, [[5], [5], [5]]), [[0], [0], [0]]);
});

test("an aligned wheel needs no turn at entry and a missing later reading stops the walk", () => {
  for (const aligned of [true, false]) {
    let entries = 0;
    const answer = walkRolling({
      rig, begin, cuts: [0, 1], slow: 0, ready: true,
      look: (second, _side, state) => {
        if (second > 0) return "missing surface";
        ++entries;
        return {
          root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0),
          headings: [{ coordinate: 0, trail: 0, speed: 1, angle: state[7]!, way: aligned ? 0 : 0.25, change: Float64Array.of(1) }],
          move: () => new Float64Array(8),
        };
      },
    });
    assert.equal(answer, "missing surface");
    assert.equal(entries, aligned ? 1 : 2);
    assert.equal(begin[7], 0);
  }
});

test("an opening heading is read on while it halves and left undecided where it stalls", () => {
  const limit = AutoMovieGeometryMath.radians(0.1);
  // A change of 0.5 rad of the coordinate per radian halves the turn in each round, so a
  // turn of 0.25 rad is within 0.1 degrees after eight rounds. A change of 0 never turns.
  for (const [change, looked, undecided] of [[0.5, 9, false], [0, 5, true]] as const) {
    let entries = 0;
    const answer = walkRolling({
      rig, begin, cuts: [0, 1], slow: 0, ready: true,
      turnBudget: { angle: limit, distance: 0.001 },
      look: (second, _side, state) => {
        if (second > 0) return "missing surface";
        ++entries;
        return {
          root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0),
          headings: [{ coordinate: 0, trail: 0, speed: 1, angle: state[7]!, way: 0.25, change: Float64Array.of(change) }],
          move: () => new Float64Array(8),
        };
      },
    });
    assert.equal(entries, looked);
    if (!undecided) assert.equal(answer, "missing surface");
    else {
      assert.ok(typeof answer !== "string" && "undecided" in answer);
      assert.equal(answer.residual, 0.25);
      assert.equal(answer.limit, limit);
    }
  }
});

test("two scales of a stalled heading retain the residual and bound opening reads", () => {
  for (const way of [0.25, 0.5]) {
    for (const limit of [AutoMovieGeometryMath.radians(0.1), AutoMovieGeometryMath.radians(0.05)]) {
      let entries = 0;
      const answer = walkRolling({
        rig, begin, cuts: [0, 1], slow: 0, ready: true,
        turnBudget: { angle: limit, distance: 0.001 },
        look: (second, _side, state) => {
          if (second > 0) return "missing surface";
          ++entries;
          return {
            root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0),
            headings: [{ coordinate: 0, trail: 0, speed: 1, angle: state[7]!, way, change: Float64Array.of(0) }],
            move: () => new Float64Array(8),
          };
        },
      });
      assert.ok(typeof answer !== "string" && "undecided" in answer);
      assert.equal(answer.residual, way);
      assert.equal(answer.limit, limit);
      assert.ok(entries <= 5, `entries=${entries}`);
    }
  }
});

test("a range that holds the steering coordinate is a miss and the walk goes on", () => {
  const drawn = drawWheel({ kind: "cylinder", radius: 0.25 });
  assert.ok(drawn.joints);
  const held = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
    rig: {
      ...drawn,
      joints: drawn.joints.map((joint) => ({
        ...joint,
        motion: { type: "axes" as const, axes: [{ id: "turn", motion: "turn" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: -0.1, most: 0.1 }, rest: 0 }] },
      })),
    },
  }));
  let entries = 0;
  const answer = walkRolling({
    rig: held, begin, cuts: [0, 1], slow: 0, ready: true,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.1), distance: 0.001 },
    look: (second, _side, state) => {
      if (second > 0) return "missing surface";
      ++entries;
      return {
        root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0),
        headings: [{ coordinate: 0, trail: 0, speed: 1, angle: state[7]!, way: 0.25, change: Float64Array.of(1) }],
        move: () => new Float64Array(8),
      };
    },
  });
  // The settling rounds are spent, then the held turn is accepted as it stands.
  assert.equal(entries, 5);
  assert.equal(answer, "missing surface");
});

test("walkRolling merges only floating-point smooth splits and preserves small real discontinuities without extra move probes", (): void => {
  const smooth = {
    distance: 1e-9,
    angle: 1e-9,
    speed: 1e-9,
    spin: 1e-9,
    coordinateDeg: 1e-9,
  };
  const runCase = (opts: {
    readonly posJump?: number;
    readonly rateJump?: number;
    readonly valJump?: number;
    readonly forceSplit?: boolean;
  }) => {
    let moves = 0;
    const walked = walkRolling({
      rig,
      begin,
      cuts: [0, 0.5, 1],
      slow: 0,
      ready: true,
      mustSplit: opts.forceSplit ? new Set([0.5]) : new Set(),
      isEntrySmooth: () => true,
      smooth,
      look: (second, side) => {
        const after = second > 0.5 || (second === 0.5 && side === "right");
        return {
          root: {
            position: { x: after ? (opts.posJump ?? 0) : 0, y: 0, z: 0 },
            rotation: TRIAL_ORIGIN.rotation,
          },
          stated: TRIAL_ORIGIN,
          reach: 0.25,
          values: Float64Array.of(after ? (opts.valJump ?? 0) : 0),
          headings: [],
          move: () => {
            ++moves;
            return Float64Array.of(0, 0, 0, 0, 0, 0, 0, 1 + (after ? (opts.rateJump ?? 0) : 0));
          },
        };
      },
    });
    return { walked, moves };
  };

  // Genuinely C1-smooth spline knot (Horner rounding O(1e-13)) merges into one stretch.
  const merged = runCase({ posJump: 1e-13, rateJump: 1e-12 });
  assert.ok(typeof merged.walked !== "string" && !("undecided" in merged.walked));
  assert.equal(merged.walked.stretches.length, 1);

  // Small real discontinuities (which a loose 1e-6 / 1e-3 guard would erase) MUST split:
  // 1) 5e-7 m real position step splits AND short-circuits before calling left/right move(zeros).
  const posSplit = runCase({ posJump: 5e-7 });
  assert.ok(typeof posSplit.walked !== "string" && !("undecided" in posSplit.walked));
  assert.equal(posSplit.walked.stretches.length, 2);
  assert.equal(posSplit.moves, merged.moves - 2, "position jump skips extra seam move() probes");

  // 2) 5e-4 deg/s real rate corner (e.g., slow reversal / start from rest) splits cleanly.
  const rateSplit = runCase({ rateJump: 5e-4 });
  assert.ok(typeof rateSplit.walked !== "string" && !("undecided" in rateSplit.walked));
  assert.equal(rateSplit.walked.stretches.length, 2);

  // 3) 1e-5 deg unled joint value jump splits AND skips seam move() probes.
  const valSplit = runCase({ valJump: 1e-5 });
  assert.ok(typeof valSplit.walked !== "string" && !("undecided" in valSplit.walked));
  assert.equal(valSplit.walked.stretches.length, 2);
  assert.equal(valSplit.moves, merged.moves - 2, "joint jump skips extra seam move() probes");

  // 4) Explicit mustSplit always splits even when smooth and skips seam move() probes.
  const forced = runCase({ forceSplit: true });
  assert.ok(typeof forced.walked !== "string" && !("undecided" in forced.walked));
  assert.equal(forced.walked.stretches.length, 2);
  assert.equal(forced.moves, merged.moves - 2, "mustSplit skips extra seam move() probes");
});

test("walkRolling turnBudget handles nonlinear, multi-revolution, varying/reversing spin, sub-mm/zero/varying reach, and budgets below 1/64 within 0.5 deg and 0.5%", (): void => {
  // Independent RK4 reference for d(theta)/dt = omega(theta, t), dx/dt = reach(t) * omega(theta, t).
  const integrateRef = (
    duration: number,
    omegaOf: (theta: number, t: number) => number,
    reachOf: (t: number) => number,
    refSteps: number = 8000,
  ): { readonly exactTheta: number; readonly exactX: number; readonly maxReach: number } => {
    let theta = 0;
    let x = 0;
    let maxReach = reachOf(0);
    const h = duration / refSteps;
    for (let i = 0; i < refSteps; ++i) {
      const t = i * h;
      const tm = t + 0.5 * h;
      const te = t + h;
      const r0 = reachOf(t);
      const rm = reachOf(tm);
      const re = reachOf(te);
      if (rm > maxReach) maxReach = rm;
      if (re > maxReach) maxReach = re;
      const k1 = omegaOf(theta, t);
      const k2 = omegaOf(theta + 0.5 * h * k1, tm);
      const k3 = omegaOf(theta + 0.5 * h * k2, tm);
      const k4 = omegaOf(theta + h * k3, te);
      theta += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
      x += (h / 6) * (r0 * k1 + 2 * rm * k2 + 2 * rm * k3 + re * k4);
    }
    return { exactTheta: theta, exactX: x, maxReach };
  };

  const quatZ = (theta: number) => ({
    x: 0,
    y: 0,
    z: AutoMovieGeometryMath.sin(theta / 2),
    w: AutoMovieGeometryMath.cos(theta / 2),
  });
  const measureRollingPolicy = (
    candTheta: number,
    candX: number,
    exactTheta: number,
    exactX: number,
    referenceExtent: number,
    characteristicExtent?: number,
  ): { readonly degErr: number; readonly relPosErr: number; readonly passes: boolean } => {
    const candQ = quatZ(candTheta);
    const exactQ = quatZ(exactTheta);
    const candP = { x: candX, y: 0, z: 0 };
    const exactP = { x: exactX, y: 0, z: 0 };
    const degErr = AutoMovieGeometryTolerance.rotationErrorDegrees(candQ, exactQ);
    const scale = referenceExtent > 0 ? referenceExtent : (characteristicExtent ?? 0);
    const posErr = AutoMovieGeometryTolerance.positionError(candP, exactP);
    const relPosErr = scale > 0 ? posErr / scale : posErr;
    return {
      degErr,
      relPosErr,
      passes:
        AutoMovieGeometryTolerance.withinRotation(candQ, exactQ) &&
        AutoMovieGeometryTolerance.withinPosition(
          candP,
          exactP,
          referenceExtent,
          characteristicExtent,
        ),
    };
  };

  const runCase = (opts: {
    readonly duration: number;
    readonly omegaOf: (theta: number, t: number) => number;
    readonly reachOf: (t: number) => number;
    readonly turnBudget?: {
      readonly angle: number;
      readonly distance: number;
      readonly characteristicExtent?: number;
    };
    readonly evalExtent?: number;
  }) => {
    const ref = integrateRef(opts.duration, opts.omegaOf, opts.reachOf);
    let moves = 0;
    let looks = 0;
    const walked = walkRolling({
      rig,
      begin,
      cuts: [0, opts.duration],
      slow: 0,
      ready: true,
      turnBudget: opts.turnBudget,
      look: (second, _side, state) => {
        ++looks;
        const theta = 2 * AutoMovieGeometryMath.atan2(state[5]!, state[6]!);
        const w = opts.omegaOf(theta, second);
        const r = opts.reachOf(second);
        return {
          root: TRIAL_ORIGIN,
          stated: TRIAL_ORIGIN,
          reach: r,
          values: Float64Array.of(0),
          headings: [],
          move: () => {
            ++moves;
            return Float64Array.of(
              r * w,
              0,
              0,
              0,
              0,
              0.5 * w * state[6]!,
              -0.5 * w * state[5]!,
              0,
            );
          },
        };
      },
    });
    assert.ok(typeof walked !== "string" && !("undecided" in walked));
    const finalTheta = 2 * AutoMovieGeometryMath.atan2(walked.state[5]!, walked.state[6]!);
    const finalX = walked.state[0]!;
    return {
      moves,
      looks,
      returnedReach: walked.reach,
      exactTheta: ref.exactTheta,
      exactX: ref.exactX,
      ...measureRollingPolicy(
        finalTheta,
        finalX,
        ref.exactTheta,
        ref.exactX,
        ref.maxReach,
        opts.evalExtent,
      ),
    };
  };

  // Preserve original 4 + 2*sin(theta) regression AND stronger 8 + 6*sin(2*theta) nonlinear case:
  const reach = 0.5;
  for (const omegaOf of [
    (theta: number) => 4 + 2 * AutoMovieGeometryMath.sin(theta),
    (theta: number) => 8 + 6 * AutoMovieGeometryMath.sin(2 * theta),
  ] as const) {
    const tight = runCase({ duration: 0.5, omegaOf, reachOf: () => reach });
    const below = runCase({
      duration: 0.5,
      omegaOf,
      reachOf: () => reach,
      turnBudget: { angle: AutoMovieGeometryMath.radians(0.05), distance: 0.0005 * reach },
    });
    const policy = runCase({
      duration: 0.5,
      omegaOf,
      reachOf: () => reach,
      turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 0.005 * reach },
    });
    assert.equal(tight.passes, true);
    assert.equal(below.passes, true);
    assert.equal(
      policy.passes,
      true,
      `policy failed: degErr=${policy.degErr}, relPosErr=${policy.relPosErr}`,
    );
    assert.ok(policy.degErr > 0 && policy.relPosErr > 0, "nonzero approximation error");
    assert.ok(tight.degErr < policy.degErr, "tighter baseline has strictly smaller error");
    assert.ok(
      policy.moves < tight.moves,
      `expected policy moves (${policy.moves}) < default 1/16 (${tight.moves})`,
    );
  }

  // Real over-budget run and exact inclusive boundary checks on 8 + 6*sin(2*theta):
  const steep = (theta: number) => 8 + 6 * AutoMovieGeometryMath.sin(2 * theta);
  const policySteep = runCase({
    duration: 0.5,
    omegaOf: steep,
    reachOf: () => reach,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 0.005 * reach },
  });
  const overBudget = runCase({
    duration: 0.5,
    omegaOf: steep,
    reachOf: () => reach,
    turnBudget: { angle: AutoMovieGeometryMath.radians(15), distance: 0.25 * reach },
  });
  assert.equal(overBudget.passes, false);
  assert.ok(overBudget.moves < policySteep.moves);
  assert.equal(
    measureRollingPolicy(
      policySteep.exactTheta + AutoMovieGeometryMath.radians(0.5),
      policySteep.exactX,
      policySteep.exactTheta,
      policySteep.exactX,
      reach,
    ).passes,
    true,
  );
  assert.equal(
    measureRollingPolicy(
      policySteep.exactTheta,
      policySteep.exactX + 0.005 * reach,
      policySteep.exactTheta,
      policySteep.exactX,
      reach,
    ).passes,
    true,
  );
  assert.equal(
    measureRollingPolicy(
      policySteep.exactTheta + AutoMovieGeometryMath.radians(0.501),
      policySteep.exactX,
      policySteep.exactTheta,
      policySteep.exactX,
      reach,
    ).passes,
    false,
  );
  assert.equal(
    measureRollingPolicy(
      policySteep.exactTheta,
      policySteep.exactX + 0.00501 * reach,
      policySteep.exactTheta,
      policySteep.exactX,
      reach,
    ).passes,
    false,
  );

  // Tightening JUST ONE budget below the old MIN_TURN=1/64 floor must genuinely refine:
  const defaultSteep = runCase({ duration: 0.5, omegaOf: steep, reachOf: () => reach });
  const ultraAngleOnly = runCase({
    duration: 0.5,
    omegaOf: steep,
    reachOf: () => reach,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.002), distance: 10 },
  });
  const ultraDistOnly = runCase({
    duration: 0.5,
    omegaOf: steep,
    reachOf: () => reach,
    turnBudget: { angle: 10, distance: 1e-5 * reach },
  });
  assert.ok(
    ultraAngleOnly.moves > defaultSteep.moves && ultraAngleOnly.degErr < defaultSteep.degErr,
    `angle-only budget below 1/64 must refine: ${JSON.stringify({ ultraAngleOnly, defaultSteep })}`,
  );
  assert.ok(
    ultraDistOnly.moves > defaultSteep.moves && ultraDistOnly.relPosErr < defaultSteep.relPosErr,
    `distance-only budget below 1/64 must refine: ${JSON.stringify({ ultraDistOnly, defaultSteep })}`,
  );

  // Zero-reach cases: recompute exactX = 0 for bodyReach=0; distinguish owner characteristicExtent (0.25 m wheel radius)
  // from absent reference (angle-only), asserting BOTH degErr <= 0.5 and relPosErr <= 0.005:
  const zeroOwnerExtent = runCase({
    duration: 0.5,
    omegaOf: steep,
    reachOf: () => 0,
    turnBudget: {
      angle: AutoMovieGeometryMath.radians(0.5),
      distance: 0.005 * 0.25,
      characteristicExtent: 0.25,
    },
    evalExtent: 0.25,
  });
  assert.equal(zeroOwnerExtent.passes, true);
  assert.equal(zeroOwnerExtent.relPosErr, 0);
  const zeroAngleOnly = runCase({
    duration: 0.5,
    omegaOf: steep,
    reachOf: () => 0,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 0.005 },
    evalExtent: 0.25,
  });
  assert.equal(zeroAngleOnly.passes, true);
  assert.equal(zeroAngleOnly.relPosErr, 0);

  // Positive sub-mm reach (2e-4 m < old 1e-3 MIN_EXTENT): honors true 2e-4 m without flooring to 1 mm:
  const subMm = 2e-4;
  const subMmCase = runCase({
    duration: 0.5,
    omegaOf: steep,
    reachOf: () => subMm,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 0.005 * subMm },
    evalExtent: subMm,
  });
  assert.equal(
    subMmCase.passes,
    true,
    `sub-mm reach failed: degErr=${subMmCase.degErr}, relPosErr=${subMmCase.relPosErr}`,
  );
  assert.ok(Math.abs(subMmCase.returnedReach - subMm) <= 1e-12);
  assert.ok(subMmCase.moves < defaultSteep.moves);

  // Multi-revolution (> 4*pi), accelerating varying spin (starts slow at 0.5, ramps to 18.5 rad/s),
  // reversed spin (crosses zero with high |omega'|), and shrinking reach (proves returnedReach is max, not last):
  const varying = runCase({
    duration: 1.5,
    omegaOf: (theta, t) => 0.5 + 12 * t + 3 * AutoMovieGeometryMath.sin(theta),
    reachOf: (t) => 0.6 - 0.3 * t,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 0.005 * 0.6 },
    evalExtent: 0.6,
  });
  assert.ok(varying.exactTheta > 4 * Math.PI, "covers several revolutions");
  assert.equal(
    varying.passes,
    true,
    `varying multi-rev failed: degErr=${varying.degErr}, relPosErr=${varying.relPosErr}`,
  );
  assert.ok(
    Math.abs(varying.returnedReach - 0.6) <= 1e-12,
    `expected max reach 0.6, got ${varying.returnedReach}`,
  );

  const reversing = runCase({
    duration: 1.0,
    omegaOf: (theta, t) => 12 * AutoMovieGeometryMath.cos(2 * Math.PI * t) + 2 * AutoMovieGeometryMath.sin(theta),
    reachOf: () => 0.4,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 0.005 * 0.4 },
    evalExtent: 0.4,
  });
  assert.equal(
    reversing.passes,
    true,
    `reversing spin failed: degErr=${reversing.degErr}, relPosErr=${reversing.relPosErr}`,
  );
});

test("walkRolling reports undecided at the binary64 representability floor when turnBudget cannot be met, while converged adjacent floats succeed", (): void => {
  const t0 = 1;
  const t1 = 1 + Number.EPSILON;
  const dt = t1 - t0;
  // Converged adjacent-float step: turn over dt is tiny (<< budget), so it succeeds cleanly.
  const ok = walkRolling({
    rig,
    begin,
    cuts: [t0, t1],
    slow: 0,
    ready: true,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 1e-3 },
    look: () => ({
      root: TRIAL_ORIGIN,
      stated: TRIAL_ORIGIN,
      reach: 0.25,
      values: Float64Array.of(0),
      headings: [],
      move: () => Float64Array.of(0, 0, 0, 0, 0, 0.5, 0, 0),
    }),
  });
  assert.ok(typeof ok !== "string" && !("undecided" in ok));

  // Unresolvable adjacent-float step: angular speed requires > 1 rad over 1 ULP, exceeding turnBudget.
  const omega = 1 / dt;
  const blocked = walkRolling({
    rig,
    begin,
    cuts: [t0, t1],
    slow: 0,
    ready: true,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 1e-3 },
    look: () => ({
      root: TRIAL_ORIGIN,
      stated: TRIAL_ORIGIN,
      reach: 0.25,
      values: Float64Array.of(0),
      headings: [],
      move: () => Float64Array.of(0, 0, 0, 0, 0, omega / 2, 0, 0),
    }),
  });
  assert.ok(typeof blocked === "object" && "undecided" in blocked, JSON.stringify(blocked));
  assert.equal(blocked.second, t0);
  assert.equal(blocked.end, t1);
  assert.ok(blocked.residual > blocked.limit);

  // Steered branch also reports undecided rather than silently accepting an over-budget binary64 floor step.
  const steeredBlocked = walkRolling({
    rig,
    begin,
    cuts: [t0, t1],
    slow: 0,
    ready: true,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 1e-3 },
    look: (_s, _side, state) => ({
      root: TRIAL_ORIGIN,
      stated: TRIAL_ORIGIN,
      reach: 0.25,
      values: Float64Array.of(0),
      headings: [{ coordinate: 0, trail: 0, speed: 1, angle: state[7]!, way: 0, change: Float64Array.of(1) }],
      move: () => Float64Array.of(0, 0, 0, 0, 0, omega / 2, 0, 0),
    }),
  });
  assert.ok(typeof steeredBlocked === "object" && "undecided" in steeredBlocked, JSON.stringify(steeredBlocked));
  assert.ok(steeredBlocked.residual > steeredBlocked.limit);

  // A stationary root gives no spin residual. A one-degree change of
  // joint rate times the step still exceeds four times 0.1 degrees.
  const joint = walkRolling({
    rig, begin, cuts: [t0, t1], slow: 0, ready: true,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.1), distance: 1e-3 },
    look: (second) => ({
      root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0), headings: [],
      move: () => Float64Array.of(0, 0, 0, 0, 0, 0, 0, second === t0 ? 0 : 1 / dt),
    }),
  });
  assert.ok(typeof joint === "object" && "undecided" in joint);
  assert.equal(joint.residual, 1);
  assert.ok(Math.abs(joint.limit - 0.4) <= Number.EPSILON);
  assert.match(joint.undecided, /deg/);
});

test("walkRolling refines a non-spinning wheel across a symmetric velocity peak where v(0) == v(2/3) while keeping constant speed O(1)", (): void => {
  const rig: IAutoMovieResolvedRig = {
    coordinates: [{ unit: "deg", least: -Infinity, most: Infinity }],
  } as unknown as IAutoMovieResolvedRig;
  const begin: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0);
  const radius: number = 0.1;
  // Exact cubic z(t) = 0.6 * (3*(t/2)^2 - 2*(t/2)^3) on [0, 1.5]:
  // v(t) = 0.9 * (t - t^2 / 2), so on [0.75, 1.5] we have v(0.75) === v(1.25) === 0.421875.
  const rateDeg = (t: number): number => AutoMovieGeometryMath.degrees((0.9 * (t - 0.5 * t * t)) / radius);
  const walked = walkRolling({
    rig,
    begin,
    cuts: [0, 1.5],
    slow: 0,
    ready: true,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 1e-3 },
    look: (second) => ({
      root: TRIAL_ORIGIN,
      stated: TRIAL_ORIGIN,
      reach: radius,
      values: Float64Array.of(0),
      headings: [],
      move: () => Float64Array.of(0, 0, 0, 0, 0, 0, 0, rateDeg(second)),
    }),
  });
  assert.ok(typeof walked !== "string" && !("undecided" in walked));
  const views = walked.stretches.flat();
  const secondHalfCount: number = views.filter(({ second }) => second > 0.75 && second < 1.5).length;
  assert.ok(secondHalfCount >= 1, `expected refinement inside (0.75, 1.5) across symmetric peak, got ${secondHalfCount}`);

  // Constant-speed control still takes O(1) views (0, 0.75, 1.5) with no extra splits.
  const constant = walkRolling({
    rig,
    begin,
    cuts: [0, 1.5],
    slow: 0,
    ready: true,
    turnBudget: { angle: AutoMovieGeometryMath.radians(0.5), distance: 1e-3 },
    look: () => ({
      root: TRIAL_ORIGIN,
      stated: TRIAL_ORIGIN,
      reach: radius,
      values: Float64Array.of(0),
      headings: [],
      move: () => Float64Array.of(0, 0, 0, 0, 0, 0, 0, 180),
    }),
  });
  assert.ok(typeof constant !== "string" && !("undecided" in constant));
  assert.equal(constant.stretches.flat().length, 3);
});
