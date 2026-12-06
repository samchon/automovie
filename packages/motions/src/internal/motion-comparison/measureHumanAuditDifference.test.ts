import type { IAutoMovieMotionHumanAuditMotion } from "@automovie/interface";

import { resolvedBones } from "../../../../../tooling/test-runner/src/support/motions/resolvedBones";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { measureHumanAuditDifference } from "./measureHumanAuditDifference";

/** How a test person stands and moves. */
interface IPersonShape {
  /** Seconds the motion lasts. */
  end: number;
  /** Metres the left hand stands above the right. */
  lift?: number;
  /** The plane `x = mirror` the person is reflected in, sides swapped. */
  mirror?: number;
  /** Whether the person has hands. */
  hands?: boolean;
}

/**
 * Hips at (0, 1, 0) and hands 0.2 m either side rising 0.1 m a second,
 * counting its reader preparations and reads.
 */
function person({ end, lift = 0, mirror, hands = true }: IPersonShape): {
  motion: IAutoMovieMotionHumanAuditMotion;
  prepared: () => number;
  reads: () => number;
} {
  let prepared: number = 0;
  let reads: number = 0;
  const x = (v: number): number => (mirror === undefined ? v : 2 * mirror - v);
  return {
    motion: {
      end,
      segments: () => [],
      bones: () => {
        ++prepared;
        return (t: number) => {
          ++reads;
          const y: number = 1 + 0.1 * t;
          return resolvedBones([
            ["hips", { x: x(0), y: 1, z: 0 }],
            ...(hands
              ? ([
                  [mirror === undefined ? "leftHand" : "rightHand", { x: x(0.2), y: y + lift, z: 0 }],
                  [mirror === undefined ? "rightHand" : "leftHand", { x: x(-0.2), y, z: 0 }],
                ] as const)
              : []),
          ]);
        };
      },
    },
    prepared: (): number => prepared,
    reads: (): number => reads,
  };
}

describe("measureHumanAuditDifference", () => {
  test("measures nothing between a motion and itself", () => {
    const { motion } = person({ end: 2 });
    assert.deepEqual(measureHumanAuditDifference(motion, motion, "a"), {
      distance: { value: 0, time: 0, where: "none" },
      duration: 0,
    });
  });

  test("finds the first largest joint distance over the shorter motion and the length difference", () => {
    const { motion } = person({ end: 2 });
    const { motion: raised } = person({ end: 1.5, lift: 0.1 });
    const { distance, duration } = measureHumanAuditDifference(motion, raised, "a");
    assert.equal(distance.where, "leftHand");
    assert.equal(distance.time, 0);
    assert.ok(Math.abs(distance.value - 0.1) < 1e-12);
    assert.equal(duration, 0.5);
  });

  test("compares a mirror image side for side only when told the mirror plane", () => {
    const { motion } = person({ end: 2 });
    const { motion: mirrored } = person({ end: 2, mirror: 0.5 });
    const reflected = measureHumanAuditDifference(motion, mirrored, "a", {
      mirror: 0.5,
      other: "b",
    });
    assert.ok(reflected.distance.value < 1e-12);
    // Unreflected, each hand stands 1 m from the other's twin.
    const plain = measureHumanAuditDifference(motion, mirrored, "a", { rate: 4 });
    assert.ok(Math.abs(plain.distance.value - 1) < 1e-12);
  });

  test("refuses a second motion without a counterpart joint", () => {
    const { motion } = person({ end: 2 });
    const { motion: handless } = person({ end: 2, hands: false });
    assert.throws(
      () => measureHumanAuditDifference(motion, handless, "a"),
      /no counterpart of leftHand/,
    );
  });

  test("prepares each motion's reader once and reads it once per grid instant", () => {
    const first = person({ end: 2 });
    const second = person({ end: 1.5 });
    measureHumanAuditDifference(first.motion, second.motion, "a", { rate: 4 });
    assert.deepEqual([first.prepared(), second.prepared()], [1, 1]);
    // 0 to 1.5 s at 4 Hz is 7 instants.
    assert.deepEqual([first.reads(), second.reads()], [7, 7]);
  });
});
