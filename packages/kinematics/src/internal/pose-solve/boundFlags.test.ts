import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";
import { boundFlags } from "./boundFlags";
import { holdPose } from "./holdPose";
import { solvePose } from "./solvePose";

describe("boundFlags and missed-pose holdPose bypass", (): void => {
  test("matches holdPose atLeast and atMost flags across interior, lower, upper, and pinned bounds", (): void => {
    const freedoms: readonly IPoseProblem.IFreedom[] = [
      { body: 0, kind: "turn", axis: -1, coordinate: 0, scale: 1, width: 2, step: 0.5, cost: 1, habit: true, comfort: null },
      { body: 0, kind: "turn", axis: -1, coordinate: 1, scale: 1, width: 4, step: 0.5, cost: 1, habit: true, comfort: null },
      { body: 0, kind: "turn", axis: -1, coordinate: 2, scale: 1, width: 1, step: 0.5, cost: 1, habit: true, comfort: null },
      { body: 0, kind: "turn", axis: -1, coordinate: 3, scale: 1, width: 3, step: 0.5, cost: 1, habit: true, comfort: null },
    ];
    const box: IPoseBox = {
      least: Float64Array.of(-1e-7, -0.5, 0, -0.2),
      most: Float64Array.of(0.5, 2e-6, 0, 0.2),
      limits: new Array(8).fill(null),
      lines: [],
      dents: [],
    };
    const fast = boundFlags(freedoms, box);
    const full = holdPose(
      { freedoms },
      {
        pose: { bodies: [] },
        rows: [],
        misses: [],
        departure: new Float64Array(4),
        ease: {
          bends: Float64Array.of(1, 1, 1, 1),
          weights: Float64Array.of(1, 1, 1, 1),
          offsets: Float64Array.of(0, 0, 0, 0),
          cost: 0,
        },
        box,
        findings: [],
      },
    );
    assert.deepEqual([...fast.atLeast], [1, 0, 1, 0]);
    assert.deepEqual([...fast.atMost], [0, 1, 1, 0]);
    assert.deepEqual([...fast.atLeast], [...full.atLeast]);
    assert.deepEqual([...fast.atMost], [...full.atMost]);
  });

  test("solvePose performs zero holdPose load factorizations on a missed pose and runs holdPose on a met pose", (): void => {
    const rig = drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]);
    const unreachable = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [wishFrame({ id: "far", of: { type: "body", body: "arm", frame: "tip" }, hold: { x: 5, y: 0, z: 0 } })],
    });
    let missedCalls: number = 0;
    const missedRes = solvePose(
      { ...askPose(unreachable), rounds: 20 },
      (problem, state) => {
        ++missedCalls;
        return holdPose(problem, state);
      },
    );
    assert.equal(missedRes.success, true);
    assert.equal(missedCalls, 0, "missed pose must skip holdPose load factorization");

    const reachable = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [wishFrame({ id: "near", of: { type: "body", body: "arm", frame: "tip" }, hold: { z: 0.3 } })],
    });
    let metCalls: number = 0;
    const metRes = solvePose(
      { ...askPose(reachable), rounds: 40 },
      (problem, state) => {
        ++metCalls;
        return holdPose(problem, state);
      },
    );
    assert.equal(metRes.success, true);
    assert.equal(metCalls, 1, "met pose must run holdPose");
  });

  test("solvePose skips holdPose and avoids non-stationary KKT rate locks when a met pose is not eased", (): void => {
    const rig = drawChain("arm", [
      { length: 0.5, freedom: { range: { least: 0, most: 150 } } },
      { length: 0.5, freedom: { range: { least: -150, most: 150 } } },
    ]);
    // At [0 deg, 60 deg], tip z = 0.5 * sin(60 deg) = sqrt(3) / 4; joint-1 sits on its lower bound 0.
    // With near = [0 deg, 0 deg], the non-stationary objective slope pulls joint-1 into its lower bound,
    // so calling holdPose when !eased would freeze joint-1 at rate 0 instead of letting it move inward.
    const zTarget: number = Math.sqrt(3) / 4;
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [wishFrame({ id: "tip-z", of: { type: "body", body: "arm", frame: "tip" }, hold: { z: zTarget } })],
    });
    const base = askPose(stated);
    const near = {
      bodies: base.near.bodies.map((one) => ({
        ...one,
        values: Float64Array.of(0, 0),
        velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        rates: Float64Array.of(20, 0),
      })),
    };
    const guess = {
      bodies: base.near.bodies.map((one) => ({
        ...one,
        values: Float64Array.of(0, 60),
        velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
        rates: Float64Array.of(0, 0),
      })),
    };
    let uneasedCalls: number = 0;
    const res = solvePose(
      { ...base, habits: Int32Array.of(0, 1), near, guess, rounds: 1 },
      (problem, state) => {
        ++uneasedCalls;
        return holdPose(problem, state);
      },
    );
    assert.equal(res.success, true);
    assert.equal(res.value.answers.every(({ outcome }) => outcome.type === "met"), true);
    assert.equal(res.value.eased, false);
    assert.equal(uneasedCalls, 0, "met but uneased pose must skip holdPose load factorization");
    const rates = res.value.pose.bodies[0]!.rates!;
    assert.ok(rates[0]! > 0, `joint-1 must be free to move inward off its lower bound when !eased, got ${rates[0]}`);
  });
});
