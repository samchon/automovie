import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { resolvedBones } from "../../../../../tooling/test-runner/src/support/motions/resolvedBones";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { measureHumanAuditContinuity } from "./measureHumanAuditContinuity";

/** The hand's steady speed, metres per second. */
const SPEED: number = 0.5;

/** A 2 s motion of still hips and a hand along x, counting its reads. */
function sliding(
  hand: (t: number) => number,
  hips: (t: number) => number = () => 0,
): { motion: IAutoMovieMotionHumanAuditMotion; reads: () => number } {
  let reads: number = 0;
  return {
    motion: {
      end: 2,
      segments: () => [],
      bones: () => (t: number) => {
        ++reads;
        return resolvedBones([
          ["hips", { x: hips(t), y: 1, z: 0 }],
          ["leftHand", { x: hand(t), y: 1, z: 0.3 }],
        ]);
      },
    },
    reads: (): number => reads,
  };
}

/** A hand circling 1 m out at two turns a second, displaced for one frame from 1.01 s. */
function circling(step: number): IAutoMovieMotionHumanAuditMotion {
  return {
    end: 2,
    segments: () => [],
    bones: () => (t: number) => {
      const angle: number = 4 * Math.PI * t;
      const off: number = t >= 1.01 && t < 1.01 + 1 / 24 ? step : 0;
      return resolvedBones([
        ["hips", { x: 0, y: 1, z: 0 }],
        ["leftHand", { x: Math.cos(angle) + off, y: 1, z: Math.sin(angle) }],
      ]);
    },
  };
}

describe("measureHumanAuditContinuity", () => {
  test("reads a steady hand's speed relative to the hips without a jump or reversal", () => {
    const steady = measureHumanAuditContinuity(sliding((t) => SPEED * t).motion, "a");
    assert.ok(Math.abs(steady.speed.value - SPEED) < 1e-9);
    assert.equal(steady.speed.where, "leftHand");
    assert.equal(steady.jump.value, 0);
    assert.equal(steady.reversal.value, 0);
    const carried = measureHumanAuditContinuity(
      sliding((t) => SPEED * t, (t) => SPEED * t).motion,
      "a",
    );
    assert.ok(carried.speed.value < 1e-9);
  });

  test("resolves a step to its size within the step's finest interval", () => {
    const { jump } = measureHumanAuditContinuity(
      sliding((t) => SPEED * t + (t >= 1.01 ? 0.1 : 0)).motion,
      "a",
    );
    // The steady travel over 1 / (24 × 4⁵) s is under 0.1 mm.
    assert.ok(jump.value >= 0.1 && jump.value <= 0.1 + 1e-4, `${jump.value} m`);
    assert.equal(jump.where, "leftHand");
    assert.ok(jump.time >= 1 && jump.time <= 1.01, `${jump.time} s`);
  });

  test("reads a one-frame spike as an out-and-back by its shorter leg", () => {
    const { reversal } = measureHumanAuditContinuity(
      sliding((t) => SPEED * t + (Math.abs(t - 1) < 1e-12 ? 0.05 : 0)).motion,
      "a",
    );
    // Out by 0.05 + d and back by 0.05 - d, d the steady frame's travel.
    assert.ok(Math.abs(reversal.value - (0.05 - SPEED / 24)) < 1e-9);
    assert.ok(Math.abs(reversal.time - 1) < 1e-9);
    assert.equal(reversal.where, "leftHand");
  });

  test("finds a step riding a fast turn and chases no smooth turn or sway", () => {
    const { jump } = measureHumanAuditContinuity(circling(0.02), "a");
    // The turn adds under 1 mm over the finest interval.
    assert.ok(jump.value >= 0.02 && jump.value <= 0.021, `${jump.value} m`);
    assert.equal(measureHumanAuditContinuity(circling(0), "a").jump.value, 0);
    assert.equal(
      measureHumanAuditContinuity(sliding((t) => 0.3 * Math.sin(2 * Math.PI * t)).motion, "a")
        .jump.value,
      0,
    );
  });

  test("passes a slide that starts at once, whose displacement halves with the interval", () => {
    const { jump } = measureHumanAuditContinuity(
      sliding((t) => 3 * Math.max(0, t - 1.01)).motion,
      "a",
    );
    assert.ok(jump.value < 0.005, `${jump.value * 1000} mm`);
  });

  test("reads a smooth motion once per grid instant", () => {
    const { motion, reads } = sliding((t) => SPEED * t);
    measureHumanAuditContinuity(motion, "a");
    // 0 to 2 s at 24 Hz.
    assert.equal(reads(), 49);
  });
});
