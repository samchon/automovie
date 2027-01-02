import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { softminCeiling } from "./softminCeiling";

describe("softminCeiling", (): void => {
  test("softmin matches exact min outside the blend radius and stays C1 smooth inside it", (): void => {
    assert.equal(softminCeiling.softmin(1.0, 2.0, 0.04), 1.0);
    assert.equal(softminCeiling.softmin(2.0, 1.0, 0.04), 1.0);
    assert.equal(softminCeiling.softmin(1.0, 1.04, 0.04), 1.0);
    assert.equal(softminCeiling.softmin(1.0, 1.0, 0), 1.0);

    // At a === b with radius r, softmin rounds smoothly by r/4 below the crease.
    const r: number = 0.08;
    const atTie: number = softminCeiling.softmin(1.0, 1.0, r);
    assert.ok(Math.abs(atTie - (1.0 - r * 0.25)) < 1e-12);

    // C1 slope continuity across the crease |a - b| = r and at a = b.
    const h: number = 1e-6;
    for (const a of [0.92, 0.96, 1.0, 1.04, 1.08]) {
      const fMinus: number = softminCeiling.softmin(a - h, 1.0, r);
      const fPlus: number = softminCeiling.softmin(a + h, 1.0, r);
      const slope: number = (fPlus - fMinus) / (2 * h);
      assert.ok(slope >= -1e-6 && slope <= 1 + 1e-6, `slope out of [0, 1] at a=${a}: ${slope}`);
    }
  });

  test("caps pelvis height monotonically as horizontal leg stride widens without popping", (): void => {
    const reach: number = 0.84;
    const margin: number = 0.008;
    const radius: number = 0.04;
    const desiredY: number = 1.42;
    const hipOffset = { x: 0.1, y: -0.5, z: 0 };

    let prevY: number = Infinity;
    for (let step: number = 0; step <= 20; ++step) {
      const z: number = step * 0.03;
      const y: number = softminCeiling(
        desiredY,
        [
          { hipOffset, target: { x: 0.1, y: 0.08, z: -z }, reach },
          { hipOffset: { x: -0.1, y: -0.5, z: 0 }, target: { x: -0.1, y: 0.08, z: z }, reach },
        ],
        { x: 0, y: desiredY, z: 0 },
        radius,
        margin,
      );
      assert.ok(y <= prevY + 1e-12, `height rose at stride z=${z}: ${y} > ${prevY}`);
      // Effective hip-to-ankle distance must remain strictly inside straight-line reach.
      const dy: number = y + hipOffset.y - 0.08;
      const dist: number = Math.sqrt(z * z + dy * dy);
      assert.ok(dist <= reach - margin + 1e-9, `stride z=${z} exceeded reach margin: ${dist}`);
      prevY = y;
    }
  });

  test("preserves common vertical translation invariance, zero-radius exactness, and boundary at/below/above straight-line reach", (): void => {
    const reach: number = 0.80;
    const margin: number = 0.01;
    const radius: number = 0.04;
    const hipOffset = { x: 0, y: -0.2, z: 0 };
    const effective: number = reach - margin; // 0.79

    // Just below, at, and just above horizontal reach boundary for zero blend radius (exact min).
    const atBelow: number = softminCeiling(
      1.2,
      [{ hipOffset, target: { x: 0, y: 0, z: effective - 0.05 }, reach }],
      { x: 0, y: 1.2, z: 0 },
      0,
      margin,
    );
    const expectedBelow: number = Math.sqrt(effective * effective - (effective - 0.05) * (effective - 0.05)) - hipOffset.y;
    assert.ok(Math.abs(atBelow - expectedBelow) < 1e-12);

    const atLimit: number = softminCeiling(
      1.2,
      [{ hipOffset, target: { x: 0, y: 0, z: effective }, reach }],
      { x: 0, y: 1.2, z: 0 },
      0,
      margin,
    );
    assert.ok(Math.abs(atLimit - (-hipOffset.y)) < 1e-12);

    const beyondLimit: number = softminCeiling(
      1.2,
      [{ hipOffset, target: { x: 0, y: 0, z: effective + 0.1 }, reach }],
      { x: 0, y: 1.2, z: 0 },
      0,
      margin,
    );
    assert.ok(Math.abs(beyondLimit - (-hipOffset.y)) < 1e-12);

    // Common vertical translation shifts ceiling by exact shift.
    const shift: number = 3.75;
    const baseY: number = softminCeiling(
      0.95,
      [{ hipOffset, target: { x: 0, y: 0.1, z: 0.35 }, reach }],
      { x: 0, y: 0.95, z: 0 },
      radius,
      margin,
    );
    const shiftedY: number = softminCeiling(
      0.95 + shift,
      [{ hipOffset, target: { x: 0, y: 0.1 + shift, z: 0.35 }, reach }],
      { x: 0, y: 0.95 + shift, z: 0 },
      radius,
      margin,
    );
    assert.ok(Math.abs((shiftedY - baseY) - shift) < 1e-12);

    // Empty legs leaves desiredHeight untouched with Object.is parity.
    assert.ok(Object.is(softminCeiling(1.25, [], { x: 0, y: 1.25, z: 0 }, radius, margin), 1.25));

    // Negative radius falls back to exact min, and margin >= reach clamps maxReach to 0 without NaN.
    assert.equal(softminCeiling.softmin(1.5, 1.2, -0.05), 1.2);
    const zeroReachY: number = softminCeiling(
      1.2,
      [{ hipOffset, target: { x: 0, y: 0.1, z: 0 }, reach: 0.005 }],
      { x: 0, y: 1.2, z: 0 },
      0,
      0.01,
    );
    assert.ok(Math.abs(zeroReachY - (0.1 - hipOffset.y)) < 1e-12);

    // Contrasting reaches: shorter chain dominates over longer chain.
    const multiY: number = softminCeiling(
      1.5,
      [
        { hipOffset: { x: 0, y: -0.2, z: 0 }, target: { x: 0, y: 0, z: 0 }, reach: 1.0 },
        { hipOffset: { x: 0, y: -0.2, z: 0 }, target: { x: 0, y: 0, z: 0 }, reach: 0.5 },
      ],
      { x: 0, y: 1.5, z: 0 },
      0,
      0,
    );
    assert.ok(Math.abs(multiY - 0.7) < 1e-12);
  });

  test("chainCeiling and pelvisRollRad distribute uneven reach ceilings smoothly and strictly within limits", (): void => {
    const rootPos = { x: 0, y: 1.4, z: 0 };
    const leftCap: number = softminCeiling.chainCeiling(
      rootPos,
      { hipOffset: { x: 0.1, y: -0.5, z: 0 }, target: { x: 0.1, y: 0.24, z: 0 }, reach: 0.84 },
      0.008,
    );
    const rightCap: number = softminCeiling.chainCeiling(
      rootPos,
      { hipOffset: { x: -0.1, y: -0.5, z: 0 }, target: { x: -0.1, y: 0.06, z: 0 }, reach: 0.84 },
      0.008,
    );
    assert.ok(Math.abs((leftCap - rightCap) - 0.18) < 1e-12);

    const limitRad: number = (10 * Math.PI) / 180;
    const hipSpan: number = 0.2;

    // Equal ceilings, zero limit, or zero hip span yield exact zero roll.
    assert.equal(softminCeiling.pelvisRollRad(1.5, 1.5, hipSpan, limitRad), 0);
    assert.equal(softminCeiling.pelvisRollRad(1.7, 1.5, hipSpan, 0), 0);
    assert.equal(softminCeiling.pelvisRollRad(1.7, 1.5, 0, limitRad), 0);

    // Odd symmetry and strict monotonic saturation strictly inside (-limitRad, +limitRad).
    let prev: number = 0;
    for (const diff of [0.002, 0.01, 0.05, 0.18, 0.5, 2.0]) {
      const pos: number = softminCeiling.pelvisRollRad(1.0 + diff, 1.0, hipSpan, limitRad);
      const neg: number = softminCeiling.pelvisRollRad(1.0, 1.0 + diff, hipSpan, limitRad);
      assert.ok(pos > prev && pos < limitRad, `roll out of (prev, limit) for diff=${diff}: ${pos}`);
      assert.ok(Math.abs(pos + neg) < 1e-15, "pelvisRollRad must be strictly odd");
      prev = pos;
    }

    // Small-step first-order slope matches raw atan2(diff, hipSpan) -> diff / hipSpan.
    const tinyDiff: number = 1e-5;
    const tinyRoll: number = softminCeiling.pelvisRollRad(1.0 + tinyDiff, 1.0, hipSpan, limitRad);
    assert.ok(Math.abs(tinyRoll - tinyDiff / hipSpan) < 1e-9);
  });
});
