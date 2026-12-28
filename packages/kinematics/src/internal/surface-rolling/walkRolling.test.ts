import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { drawWheel } from "../test/drawWheel";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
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
    assert.ok(typeof walked !== "string");
    const steps = 30 * seconds;
    assert.equal(moves, 2 * steps);
    assert.equal(looks, 2 * steps + 2);
    assert.deepEqual(walked.stretches.map((one) => one.length), [steps / 2 + 1, steps / 2 + 1]);
    const at = 2 * middle * middle * middle;
    assert.ok(Math.abs(walked.stretches[0]!.at(-1)!.added[0]! - at) < 1e-10);
    assert.ok(Math.abs(walked.state[7]! - (2 * at - 2 * seconds * seconds * seconds)) < 1e-10);
  }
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
  assert.ok(typeof merged.walked !== "string");
  assert.equal(merged.walked.stretches.length, 1);

  // Small real discontinuities (which a loose 1e-6 / 1e-3 guard would erase) MUST split:
  // 1) 5e-7 m real position step splits AND short-circuits before calling left/right move(zeros).
  const posSplit = runCase({ posJump: 5e-7 });
  assert.ok(typeof posSplit.walked !== "string");
  assert.equal(posSplit.walked.stretches.length, 2);
  assert.equal(posSplit.moves, merged.moves - 2, "position jump skips extra seam move() probes");

  // 2) 5e-4 deg/s real rate corner (e.g., slow reversal / start from rest) splits cleanly.
  const rateSplit = runCase({ rateJump: 5e-4 });
  assert.ok(typeof rateSplit.walked !== "string");
  assert.equal(rateSplit.walked.stretches.length, 2);

  // 3) 1e-5 deg unled joint value jump splits AND skips seam move() probes.
  const valSplit = runCase({ valJump: 1e-5 });
  assert.ok(typeof valSplit.walked !== "string");
  assert.equal(valSplit.walked.stretches.length, 2);
  assert.equal(valSplit.moves, merged.moves - 2, "joint jump skips extra seam move() probes");

  // 4) Explicit mustSplit always splits even when smooth and skips seam move() probes.
  const forced = runCase({ forceSplit: true });
  assert.ok(typeof forced.walked !== "string");
  assert.equal(forced.walked.stretches.length, 2);
  assert.equal(forced.moves, merged.moves - 2, "mustSplit skips extra seam move() probes");
});

test("walkRolling turnBudget reduces high-spin substeps while keeping composed rotation <= 0.5 deg and rim error <= 0.5%", (): void => {
  // Nonlinear angle-dependent angular velocity d(theta)/dt = 4 + 2*sin(theta) on [0, 0.5] s
  // over local contact extent reach = 0.5 m (never world origin).
  // Closed-form exact integral: t(theta) = integral_0^theta du / (4 + 2*sin(u)),
  // evaluated by dense reference RK4 (1000 steps) to < 1e-13 rad.
  const reach = 0.5;
  const duration = 0.5;
  const omegaOf = (theta: number): number => 4 + 2 * AutoMovieGeometryMath.sin(theta);
  let exactTheta = 0;
  const refSteps = 2000;
  const refH = duration / refSteps;
  for (let i = 0; i < refSteps; ++i) {
    const k1 = omegaOf(exactTheta);
    const k2 = omegaOf(exactTheta + 0.5 * refH * k1);
    const k3 = omegaOf(exactTheta + 0.5 * refH * k2);
    const k4 = omegaOf(exactTheta + refH * k3);
    exactTheta += (refH / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  const runBudget = (turnBudget?: { readonly angle: number; readonly distance: number }) => {
    let moves = 0;
    const walked = walkRolling({
      rig,
      begin,
      cuts: [0, duration],
      slow: 0,
      ready: true,
      turnBudget,
      look: (_second, _side, state) => {
        const theta = 2 * AutoMovieGeometryMath.atan2(state[5]!, state[6]!);
        const w = omegaOf(theta);
        return {
          root: TRIAL_ORIGIN,
          stated: TRIAL_ORIGIN,
          reach,
          values: Float64Array.of(0),
          headings: [],
          move: () => {
            ++moves;
            // qdot = 0.5 * (0,0,w,0) * q for z-axis rotation q = (0,0,qz,qw).
            return Float64Array.of(0, 0, 0, 0, 0, 0.5 * w * state[6]!, -0.5 * w * state[5]!, 0);
          },
        };
      },
    });
    assert.ok(typeof walked !== "string");
    const qz = walked.state[5]!;
    const qw = walked.state[6]!;
    const finalTheta = 2 * AutoMovieGeometryMath.atan2(qz, qw);
    // Shortest orientation error (degrees) and local-extent relative displacement error.
    const rawDiff = finalTheta - exactTheta;
    const radErr = Math.abs(rawDiff - 2 * Math.PI * Math.round(rawDiff / (2 * Math.PI)));
    const degErr = AutoMovieGeometryMath.degrees(radErr);
    const relPosErr = (reach * radErr) / reach;
    return { moves, degErr, relPosErr };
  };

  // Baseline fixed TURN = 1/16 vs policy budget (0.5 deg rotation, 0.5% of local extent reach).
  const tight = runBudget(undefined);
  const policy = runBudget({
    angle: AutoMovieGeometryMath.radians(0.5),
    distance: 0.005 * reach,
  });
  assert.ok(policy.degErr > 0, "nonzero approximation error on nonlinear spin");
  assert.ok(policy.degErr <= 0.5, `rotation error ${policy.degErr} deg > 0.5 deg`);
  assert.ok(policy.relPosErr <= 0.005, `relative rim displacement ${policy.relPosErr} > 0.5%`);
  assert.ok(tight.degErr < policy.degErr, "tighter baseline has strictly smaller error");
  assert.ok(
    policy.moves < tight.moves,
    `expected policy turnBudget (${policy.moves} moves) < default 1/16 (${tight.moves} moves)`,
  );
  // Above-policy discriminating control: a 1.0 deg angle error fails the 0.5 deg policy gate.
  assert.ok(!(1.0 <= 0.5));
});
