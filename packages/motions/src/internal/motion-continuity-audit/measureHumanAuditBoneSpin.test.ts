import { AutoMovieEngineBoneIndex, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { resolvedBones } from "../../../../../tooling/test-runner/src/support/motions/resolvedBones";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { HUMAN_AUDIT_TURN_SNAP } from "./HUMAN_AUDIT_TURN_SNAP";
import { measureHumanAuditBoneSpin } from "./measureHumanAuditBoneSpin";

/** The head's steady turn, degrees per second. */
const RATE: number = 90;

/** The snap, degrees. */
const SNAP: number = 20;

const aroundY = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/** A 2 s head turning about y by an angle in degrees, counting its reads. */
function turning(angle: (t: number) => number): {
  motion: IAutoMovieMotionHumanAuditMotion;
  reads: () => number;
} {
  let reads: number = 0;
  return {
    motion: {
      end: 2,
      segments: () => [],
      bones: () => (t: number) => {
        ++reads;
        return resolvedBones([["head", { x: 0, y: 1.6, z: 0 }]], aroundY(angle(t)));
      },
    },
    reads: (): number => reads,
  };
}

describe("measureHumanAuditBoneSpin", () => {
  test("reads a steady turn's rate without a snap", () => {
    const { spin, turn } = measureHumanAuditBoneSpin(turning((t) => RATE * t).motion, "a");
    assert.ok(Math.abs(spin.value - RATE) < 1e-6);
    assert.equal(spin.where, "head");
    assert.equal(turn.value, 0);
  });

  test("resolves a snap to its size within its finest half", () => {
    const { spin, turn } = measureHumanAuditBoneSpin(
      turning((t) => RATE * t + (t >= 1.01 ? SNAP : 0)).motion,
      "a",
    );
    // The steady turn over 1 / (24 × 2¹⁰) s is under 0.005°.
    assert.ok(turn.value >= SNAP && turn.value <= SNAP + 0.005, `${turn.value}°`);
    assert.equal(turn.where, "head");
    assert.ok(turn.time >= 1 && turn.time <= 1.01, `${turn.time} s`);
    assert.ok(Math.abs(spin.value - (RATE + SNAP * 24)) < 1e-6);
  });

  test("reads an antipodal quaternion as the same rotation", () => {
    const steady = turning((t) => RATE * t).motion;
    const flipped: IAutoMovieMotionHumanAuditMotion = {
      ...steady,
      bones: (subject) => {
        const read = steady.bones(subject);
        return (t) => {
          const head = read(t)[AutoMovieEngineBoneIndex.head]!;
          const q = head.worldRotation;
          return resolvedBones(
            [["head", head.worldPosition]],
            t >= 1 ? { x: -q.x, y: -q.y, z: -q.z, w: -q.w } : q,
          );
        };
      },
    };
    const { spin, turn } = measureHumanAuditBoneSpin(flipped, "a");
    assert.ok(Math.abs(spin.value - RATE) < 1e-6);
    assert.equal(turn.value, 0);
  });

  test("chases no smooth speed-up and passes a twist that starts at once", () => {
    assert.equal(measureHumanAuditBoneSpin(turning((t) => 30 * t * t).motion, "a").turn.value, 0);
    const { turn } = measureHumanAuditBoneSpin(
      turning((t) => 865 * Math.max(0, t - 1.01)).motion,
      "a",
    );
    assert.ok(turn.value < HUMAN_AUDIT_TURN_SNAP, `${turn.value}°`);
  });

  test("reads the grid once and bisects only the interval holding a snap", () => {
    const steady = turning((t) => RATE * t);
    measureHumanAuditBoneSpin(steady.motion, "a");
    // 0 to 2 s at 24 Hz.
    assert.equal(steady.reads(), 49);
    const snapped = turning((t) => RATE * t + (t >= 1.01 ? SNAP : 0));
    measureHumanAuditBoneSpin(snapped.motion, "a");
    // One midpoint on each of ten levels in the interval from 1 s.
    assert.equal(snapped.reads(), 49 + 10);
  });
});
