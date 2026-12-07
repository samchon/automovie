import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionDistalTwist,
  AutoMovieEngineMotionJointProjection,
  AutoMovieEngineQuaternion,
  type IAutoMovieEngineMotionJointProjectionPairReader,
  type IAutoMovieEngineMotionWristChord,
} from "../index";

/** Hamilton product of a Z turn and 20 degrees about X. */
function wrist(turn: number): IAutoMovieQuaternion {
  const s: number = Math.sin((turn * Math.PI) / 360);
  const c: number = Math.cos((turn * Math.PI) / 360);
  const x: number = Math.sin(Math.PI / 18);
  const w: number = Math.cos(Math.PI / 18);
  return { x: c * x, y: s * x, z: s * w, w: c * w };
}

describe("AutoMovieEngineMotionDistalTwist.prepareWithProjection", (): void => {
  /**
   * A continued distal-twist solve projects each wrist demand once and skips the
   * candidates its chord bound rules out: the basin candidate whose bound lies
   * beyond the best miss and a second tie width is not projected, and the
   * crossing's boundary keeps the projection the crossing read there.
   *
   * The forearm twists about Z within ±90°, the wrist takes flexion and abduction
   * in its default range, and the request is Rz(60°) Rx(20°) from a prior twist
   * of 0. At a forearm twist t the wrist is asked Rz(60° - t) Rx(20°): at 60° it
   * shows the request exactly, so the solve crosses from 0 toward 60° and stops
   * at the edge of the 1e-6 radian band. Each wrist read is recorded by the
   * projector the solve is handed, with its chord bound.
   *
   * Scenarios:
   *
   * 1. The selected twist lies within twice the band's angle short of 60°.
   * 2. The paired projection is the projector's own answer for the selected twist's
   *    demand, to the last bit.
   * 3. No demand is projected twice.
   * 4. The forearm's far end, -90°, whose demand Rz(150°) Rx(20°) the wrist misses
   *    by over a radian, is not projected.
   *
   * @evidence contracts/development/common.md#meaningful-documentation States the read contract (each demand once, chord-ruled candidates unread) on one continued solve.
   * @evidence contracts/development/testing.md#behavioral-verification Reads a prepared distal fit with a native wrist projection wrapped to record its demands.
   * @evidence contracts/development/testing.md#independent-expectations The request is met exactly at 60°, so the band edge is 1e-6 rad short of it; the far end's demand is 150° from any wrist-only rotation's twist share.
   */
  test("a continued distal-twist solve projects each wrist demand once and skips the candidates its chord bound rules out", (): void => {
    const degrees: number = 180 / Math.PI;
    const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
    };
    const hand: IAutoMovieJointPose = {
      bone: "rightHand",
      flexion: 0,
      abduction: 0,
      twist: 0,
    };
    const skeleton = { id: "distal-twist-reads", bones: [] };
    const clampEffector: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
      AutoMovieEngineKinematics.prepareClampJointToSkeletonOf(
        "rightHand",
        skeleton,
      );
    const project: IAutoMoviePrepareJointRotationProjection.IProjector =
      AutoMovieEngineMotionJointProjection.prepare({
        domain: {
          bone: "rightHand",
          constraint: AutoMovieEngineDefaultHumanoidRom.rightHand!,
        },
        basis: axes,
        frame: undefined,
        clamp: clampEffector,
      });
    const reads: IAutoMovieQuaternion[] = [];
    const chord: IAutoMovieEngineMotionWristChord | undefined = (
      project.withQuaternion as IAutoMovieEngineMotionJointProjectionPairReader &
        AutoMovieEngineMotionJointProjection.IChorded
    ).chord;
    assert.ok(chord !== undefined, "native cardinal wrist has a chord bound");
    const recorded: IAutoMovieEngineMotionJointProjectionPairReader &
      AutoMovieEngineMotionJointProjection.IChorded =
      Object.assign(
        (
          local: IAutoMovieQuaternion,
        ): IAutoMoviePrepareJointRotationProjection.IProjection => {
          reads.push(local);
          return project.withQuaternion(local);
        },
        // The recorder returns the prepared projection's own answer, so that
        // projection's chord bound stays exact for it.
        {
          chord,
        },
      );
    const fit: (
      request: AutoMovieEngineMotionDistalTwist.IRequest,
    ) => AutoMovieEngineMotionDistalTwist.IResult =
      AutoMovieEngineMotionDistalTwist.prepareWithProjection({
        lower: "rightLowerArm",
        effector: "rightHand",
        lowerBasis: { ...axes, twistPlacement: "distal" },
        lowerFrame: undefined,
        effectorRest: identity,
        effectorBasis: axes,
        effectorFrame: undefined,
        skeleton,
        clamps: {
          lower: (joint: IAutoMovieJointPose): IAutoMovieJointPose => ({
            ...joint,
            twist: Math.max(-90, Math.min(90, joint.twist ?? 0)),
          }),
          effector: clampEffector,
        },
        projectEffector: (local: IAutoMovieQuaternion): IAutoMovieJointPose => {
          reads.push(local);
          return project(local);
        },
        projectEffectorWithQuaternion: recorded,
      });
    const result: AutoMovieEngineMotionDistalTwist.IResult = fit({
      joint: { ...hand, bone: "rightLowerArm" },
      effector: hand,
      above: identity,
      rotation: wrist(60),
      reference: 0,
    });
    const selected: number = result.joint.twist ?? 0;
    const band: number = 1e-6 * degrees;

    assert.ok(selected < 60 && selected >= 60 - 2 * band, "the twist stops at the band's edge short of 60 degrees");
    const fresh: IAutoMoviePrepareJointRotationProjection.IProjection =
      project.withQuaternion(result.projection.local);
    assert.ok(nclose(
        AutoMovieEngineQuaternion.angleAfterNormalize(
          result.projection.local,
          wrist(60 - selected),
        ),
        0,
        64 * Number.EPSILON,
      ) &&
        (["x", "y", "z", "w"] as const).every(
          (k: "x" | "y" | "z" | "w"): boolean =>
            Object.is(result.projection.quaternion[k], fresh.quaternion[k]),
        ), "the paired projection is the projector's own for the selected demand");
    assert.ok(reads.every((q: IAutoMovieQuaternion, i: number): boolean =>
        reads
          .slice(i + 1)
          .every(
            (r: IAutoMovieQuaternion): boolean =>
              !(
                Object.is(q.x, r.x) &&
                Object.is(q.y, r.y) &&
                Object.is(q.z, r.z) &&
                Object.is(q.w, r.w)
              ),
          ),
      ), "no demand is projected twice");
    assert.ok(reads.every(
        (q: IAutoMovieQuaternion): boolean =>
          AutoMovieEngineQuaternion.angleAfterNormalize(q, wrist(150)) > 1e-9,
      ), "the far end the chord bound rules out is not projected");
  });
});
