import type { IAutoMovieJointPose, IAutoMovieMotionHumanAuditRange } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { measureHumanAuditJointRange } from "./measureHumanAuditJointRange";

/** The tolerance of a subtraction, degrees. */
const ROUNDING: number = 1e-9;

describe("measureHumanAuditJointRange", () => {
  /** A second of one joint, recording the subjects asked and the instants read. */
  function posed(joint: (t: number) => IAutoMovieJointPose): {
    motion: IAutoMovieMotionHumanAuditRange.IPosed;
    asked: string[];
    read: number[];
  } {
    const asked: string[] = [];
    const read: number[] = [];
    return {
      asked,
      read,
      motion: {
        end: 1,
        pose: (subject: string) => {
          asked.push(subject);
          return (t: number) => {
            read.push(t);
            return { skeleton: "humanoid", root: null, joints: [joint(t)] };
          };
        },
      },
    };
  }
  // The elbow allows flexion 0 to 150 degrees and no abduction.
  const elbow =
    (flexion: (t: number) => number, abduction: number | null) =>
    (t: number): IAutoMovieJointPose => ({ bone: "leftLowerArm", flexion: flexion(t), abduction, twist: 0 });

  test("reads nothing for an elbow within its range, its flexion bound included", () => {
    for (const flexion of [90, 150])
      assert.deepEqual(measureHumanAuditJointRange(posed(elbow(() => flexion, null)).motion, "a", 4), {
        overshoot: { value: 0, time: 0, where: "none" },
        share: 0,
      });
  });

  test("reads a flexion past its bound by the distance at its first worst instant and the share past", () => {
    const bent = measureHumanAuditJointRange(posed(elbow((t) => (t >= 0.5 ? 160 : 90), null)).motion, "a", 4);
    assert.equal(bent.overshoot.where, "leftLowerArm flexion");
    assert.equal(bent.overshoot.time, 0.5);
    assert.ok(Math.abs(bent.overshoot.value - 10) <= ROUNDING);
    assert.ok(Math.abs(bent.share - 0.6) <= ROUNDING);
  });

  test("reads an angle on an axis the joint lacks by its magnitude", () => {
    const abducted = measureHumanAuditJointRange(posed(elbow(() => 90, -5)).motion, "a", 4);
    assert.equal(abducted.overshoot.where, "leftLowerArm abduction");
    assert.ok(Math.abs(abducted.overshoot.value - 5) <= ROUNDING);
    assert.equal(abducted.share, 1);
  });

  test("leaves a joint the table does not list unconstrained", () => {
    const hips = (): IAutoMovieJointPose => ({ bone: "hips", flexion: 400, abduction: 400, twist: 400 });
    assert.equal(measureHumanAuditJointRange(posed(hips).motion, "a", 4).share, 0);
  });

  test("asks the subject's pose once and reads it once at each grid instant", () => {
    const { motion, asked, read } = posed(elbow(() => 90, null));
    measureHumanAuditJointRange(motion, "b", 4);
    assert.deepEqual(asked, ["b"]);
    assert.deepEqual(read, [0, 0.25, 0.5, 0.75, 1]);
  });
});
