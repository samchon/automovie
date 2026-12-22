import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IGeneralJerkMove } from "./IGeneralJerkMove";
import type { IGeneralJerkProfile } from "./IGeneralJerkProfile";
import { prepareGeneralJerkBlock } from "./prepareGeneralJerkBlock";
import { prepareGeneralJerkMove } from "./prepareGeneralJerkMove";
import { prepareJerkMove } from "./prepareJerkMove";
import { readGeneralJerkMove } from "./readGeneralJerkMove";
import { synchronizeGeneralJerkMoves } from "./synchronizeGeneralJerkMoves";

function verifyProfile(move: IGeneralJerkMove, profile: IGeneralJerkProfile, label: string): void {
  const vMin = move.minVelocity ?? -move.maxVelocity;
  const aMin = move.minAcceleration ?? -move.maxAcceleration;
  const start = readGeneralJerkMove(profile, 0);
  const end = readGeneralJerkMove(profile, profile.duration);
  assert.ok(Math.abs(start.position - move.from) < 1e-8, `${label}: start p`);
  assert.ok(Math.abs(start.velocity - move.fromVelocity) < 1e-8, `${label}: start v`);
  assert.ok(Math.abs(start.acceleration - move.fromAcceleration) < 1e-8, `${label}: start a`);
  assert.ok(Math.abs(end.position - move.to) < 1e-7, `${label}: end p=${end.position} vs ${move.to}`);
  assert.ok(Math.abs(end.velocity - move.toVelocity) < 1e-7, `${label}: end v=${end.velocity} vs ${move.toVelocity}`);
  assert.ok(Math.abs(end.acceleration - move.toAcceleration) < 1e-8, `${label}: end a=${end.acceleration} vs ${move.toAcceleration}`);

  for (let i = 0; i < 7; ++i) {
    assert.ok(profile.t[i]! >= 0, `${label}: negative phase ${i}`);
    assert.ok(Math.abs(profile.j[i]!) <= move.maxJerk + 1e-9, `${label}: jerk ${i}`);
  }

  const samples = 64;
  for (let k = 0; k <= samples; ++k) {
    const t = (profile.duration * k) / samples;
    const s = readGeneralJerkMove(profile, t);
    assert.ok(s.velocity >= vMin - 1e-7 && s.velocity <= move.maxVelocity + 1e-7, `${label}: v(${t})=${s.velocity}`);
    assert.ok(s.acceleration >= aMin - 1e-7 && s.acceleration <= move.maxAcceleration + 1e-7, `${label}: a(${t})=${s.acceleration}`);
  }

  // Numerical derivative consistency across interior phase midpoints.
  const h = 1e-6;
  for (let phase = 0; phase < 7; ++phase) {
    const dur = profile.t[phase]!;
    if (dur < 1e-3) continue;
    const t0 = phase === 0 ? 0 : profile.tSum[phase - 1]!;
    const tm = t0 + dur / 2;
    const mid = readGeneralJerkMove(profile, tm);
    const lo = readGeneralJerkMove(profile, tm - h);
    const hi = readGeneralJerkMove(profile, tm + h);
    assert.ok(Math.abs(mid.velocity - (hi.position - lo.position) / (2 * h)) < 1e-6, `${label}: dp/dt phase ${phase}`);
    assert.ok(Math.abs(mid.acceleration - (hi.velocity - lo.velocity) / (2 * h)) < 1e-5, `${label}: dv/dt phase ${phase}`);
  }
}

describe("prepareGeneralJerkMove (CS-16 #13 Ruckig Step 1 + Step 2)", () => {
  test("rest-to-rest fast path matches prepareJerkMove and Ruckig reference duration", () => {
    const move: IGeneralJerkMove = {
      from: 0, to: 1, fromVelocity: 0, toVelocity: 0, fromAcceleration: 0, toAcceleration: 0,
      maxVelocity: 1, maxAcceleration: 1, maxJerk: 1,
    };
    const general = prepareGeneralJerkMove(move);
    const rest = prepareJerkMove({ from: 0, to: 1, rate: 1, acceleration: 1, jerk: 1 });
    assert.ok(general.success && rest.success);
    assert.ok(nclose(general.value.duration, rest.value.duration, 1e-12));
    assert.ok(nclose(general.value.duration, 3.1748021039, 5e-11));
    verifyProfile(move, general.value, "unit-rest-to-rest");
  });

  test("solves Step 1 and Step 2 across non-zero boundary velocity, acceleration, reversal, and asymmetric limits", () => {
    const cases: readonly [string, IGeneralJerkMove, readonly number[]][] = [
      [
        "forward-nonzero-va",
        {
          from: 0, to: 4, fromVelocity: 0.8, toVelocity: 0.4,
          fromAcceleration: 0.5, toAcceleration: -0.3,
          maxVelocity: 2, maxAcceleration: 2, maxJerk: 3,
        },
        [1.1, 1.4, 2.0],
      ],
      [
        "reversing-entry-velocity",
        {
          from: 1, to: -2, fromVelocity: 1.5, toVelocity: -0.5,
          fromAcceleration: 0.6, toAcceleration: 0.2,
          maxVelocity: 2.5, maxAcceleration: 3, maxJerk: 5,
        },
        [1.15, 1.5, 2.2],
      ],
      [
        "asymmetric-limits",
        {
          from: 0, to: 3, fromVelocity: -0.4, toVelocity: 0.6,
          fromAcceleration: -0.2, toAcceleration: 0.3,
          maxVelocity: 2.2, minVelocity: -1.4,
          maxAcceleration: 2.5, minAcceleration: -1.5,
          maxJerk: 4,
        },
        [1.2, 1.8],
      ],
      [
        "zero-distance-nonzero-velocity-loop",
        {
          from: 0, to: 0, fromVelocity: 1, toVelocity: 1,
          fromAcceleration: 0, toAcceleration: 0,
          maxVelocity: 2, maxAcceleration: 2, maxJerk: 4,
        },
        [1.5],
      ],
      [
        "short-move-high-speed-overshoot-return",
        {
          from: 0, to: 0.2, fromVelocity: 1.8, toVelocity: 0.1,
          fromAcceleration: 0.4, toAcceleration: -0.2,
          maxVelocity: 2, maxAcceleration: 2.5, maxJerk: 6,
        },
        [1.25, 1.75],
      ],
    ];

    for (const [label, move, factors] of cases) {
      const blockRes = prepareGeneralJerkBlock(move);
      assert.ok(blockRes.success, `${label}: Step 1 failed`);
      const block = blockRes.value;
      verifyProfile(move, block.profile, `${label}:step1`);

      // Reject strictly shorter than minimum.
      const tooShort = prepareGeneralJerkMove(move, Math.max(0, block.minimum * 0.5));
      assert.ok(!tooShort.success && tooShort.type === "timing", `${label}: tooShort`);

      for (const factor of factors) {
        let tf = block.minimum * factor;
        if (block.blockedA && block.blockedA.left < tf && tf < block.blockedA.right) tf = block.blockedA.right + 0.05;
        if (block.blockedB && block.blockedB.left < tf && tf < block.blockedB.right) tf = block.blockedB.right + 0.05;
        const synced = prepareGeneralJerkMove(move, tf);
        assert.ok(synced.success, `${label}: Step 2 failed at tf=${tf} (min=${block.minimum})`);
        assert.ok(Math.abs(synced.value.duration - tf) < 1e-8, `${label}: duration mismatch`);
        verifyProfile(move, synced.value, `${label}:step2(${factor})`);
      }
    }
  });

  test("detects blocked intervals and synchronizes multi-DOF non-zero boundary moves to a common duration", () => {
    // Classic Ruckig case with a blocked time interval (high forward v0 and vf over short pd).
    const blockedMove: IGeneralJerkMove = {
      from: 0, to: 1, fromVelocity: 1, toVelocity: 1,
      fromAcceleration: 0, toAcceleration: 0,
      maxVelocity: 2, maxAcceleration: 1, maxJerk: 1,
    };
    const blockRes = prepareGeneralJerkBlock(blockedMove);
    assert.ok(blockRes.success);
    const block = blockRes.value;
    assert.ok(block.blockedA !== undefined, "expected a blocked interval for constant-speed pass-through");
    const midBlocked = (block.blockedA.left + block.blockedA.right) / 2;
    const refused = prepareGeneralJerkMove(blockedMove, midBlocked);
    assert.ok(!refused.success && refused.type === "timing");

    // Multi-DOF synchronization skips blocked intervals and aligns all DOFs at one duration.
    const dof1 = blockedMove;
    const dof2: IGeneralJerkMove = {
      from: 0, to: 3, fromVelocity: 0.2, toVelocity: -0.3,
      fromAcceleration: 0.1, toAcceleration: 0,
      maxVelocity: 1.5, maxAcceleration: 1.5, maxJerk: 2,
    };
    const dof3: IGeneralJerkMove = {
      from: 2, to: -1, fromVelocity: 0.5, toVelocity: 0,
      fromAcceleration: -0.2, toAcceleration: 0,
      maxVelocity: 2, maxAcceleration: 2, maxJerk: 3,
    };
    const synced = synchronizeGeneralJerkMoves([dof1, dof2, dof3]);
    assert.ok(synced.success);
    assert.equal(synced.value.profiles.length, 3);
    for (const [i, move] of [dof1, dof2, dof3].entries()) {
      const profile = synced.value.profiles[i]!;
      assert.ok(Math.abs(profile.duration - synced.value.duration) < 1e-8);
      verifyProfile(move, profile, `sync-dof${i}`);
    }
  });

  test("rejects invalid limits and out-of-range boundary velocities or accelerations", () => {
    const valid: IGeneralJerkMove = {
      from: 0, to: 1, fromVelocity: 0, toVelocity: 0, fromAcceleration: 0, toAcceleration: 0,
      maxVelocity: 1, maxAcceleration: 1, maxJerk: 1,
    };
    assert.ok(!prepareGeneralJerkMove({ ...valid, maxJerk: 0 }).success);
    assert.ok(!prepareGeneralJerkMove({ ...valid, maxVelocity: -1 }).success);
    assert.ok(!prepareGeneralJerkMove({ ...valid, fromVelocity: 2 }).success);
    assert.ok(!prepareGeneralJerkMove({ ...valid, toAcceleration: -2 }).success);
    assert.ok(!prepareGeneralJerkMove(valid, -0.5).success);
  });
});
