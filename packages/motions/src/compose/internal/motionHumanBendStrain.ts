import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineMath,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendStrainHand } from "./IHumanBendStrainHand";
import type { IHumanBendStrainHalves } from "./IHumanBendStrainHalves";
import { HUMAN_BEND_STRAIN_UNMADE } from "./HUMAN_BEND_STRAIN_UNMADE";
import { humanBendStrainHandOf } from "./humanBendStrainHandOf";
import { humanBendStrainHalvesOf } from "./humanBendStrainHalvesOf";
import { HUMAN_BEND_STRAIN_RESERVE } from "./HUMAN_BEND_STRAIN_RESERVE";
import { humanBendStrainShare } from "./humanBendStrainShare";
import { humanBendStrainHalf } from "./humanBendStrainHalf";

/*
 * The strain of an elbow place on a prepared chain.
 * Parameter chain: The prepared chain.
 * Parameter body: The body, for the hand's range.
 * Parameter side: The arm.
 * Parameter rotation: The hand's world rotation, when its turn counts as strain.
 * Parameter neutral: The hanging arm's shoulder angles; null leaves the shoulder's
 * strain at 0.
 * Parameter lowerAxes: The lower arm's axes.
 * Returns: The strain of the shoulder's clinical angles and the lower arm's
 * world rotation, read only with a hand rotation.
 */
export function motionHumanBendStrain(
  chain: IHumanBendChain,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rotation: IAutoMovieQuaternion | undefined,
  neutral: IHumanBendSearchAngles | null,
  lowerAxes: IAutoMovieJointAxes,
): (
  u: IHumanBendSearchAngles,
  lowerWorld: () => IAutoMovieQuaternion,
) => number {
  const prepared: IHumanBendChain["prepared"] =
    chain.prepared;
  const halves: IHumanBendStrainHalves =
    humanBendStrainHalvesOf(prepared.upperDomain.constraint);
  const forearm: number | null = humanBendStrainHalf(
    prepared.lowerDomain.constraint?.twist ?? null,
  );
  const wristOf: IHumanBendStrainHand =
    humanBendStrainHandOf(chain, body, side);
  const hand: IAutoMovieJointConstraint | null = wristOf.range;
  const wrist: number | null = humanBendStrainHalf(hand?.flexion ?? null);
  const handAxes: IAutoMovieJointAxes | undefined = wristOf.axes;
  return (
    u: IHumanBendSearchAngles,
    lowerWorld: () => IAutoMovieQuaternion,
  ): number => {
    let strain: number =
      neutral === null
        ? 0
        : humanBendStrainShare(
            u.flexion - neutral.flexion,
            halves[0],
          ) +
          humanBendStrainShare(
            u.abduction - neutral.abduction,
            halves[1],
          ) +
          humanBendStrainShare(
            u.twist - neutral.twist,
            halves[2],
          );
    if (rotation !== undefined) {
      // The canonical rig rests unrotated, so the hand's rotation in the
      // forearm's frame is the turn the forearm and the wrist share.
      const needed: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(AutoMovieEngineQuaternion.inverse(lowerWorld()), rotation),
      );
      const split: IAutoMovieSwingTwistResult = AutoMovieEngineMath.decomposeSwingTwist(
        needed,
        lowerAxes.twist,
      );
      strain +=
        humanBendStrainShare(degrees(split.twist), forearm) +
        humanBendStrainShare(degrees(split.swing), wrist);
      // A turn the forearm and the wrist cannot make leaves the hand off its
      // rotation, so such a place ranks behind every place that makes it.
      // Each turn is read signed, since a wrist's range is not symmetric
      // about its rest: the forearm's about its own axis, the wrist's as
      // the clinical angles of its joint (the engine's decomposition on the
      // hand's own chart), whose signs name the same motion on either hand,
      // where a sign read about a rig axis is the other hand's opposite.
      const bent: IHumanBendSearchAngles | null =
        handAxes === undefined
          ? null
          : AutoMovieEngineKinematics.decomposeJointRotation(
              AutoMovieEngineQuaternion.normalize(split.swing),
              handAxes,
              AutoMovieEngineHumanoidRestFrame[`${side}Hand`],
              { bone: `${side}Hand`, constraint: hand },
            );
      const unmade: number =
        past(
          about(split.twist, lowerAxes.twist),
          prepared.lowerDomain.constraint?.twist,
        ) +
        (bent === null
          ? 0
          : past(bent.flexion, hand?.flexion) +
            past(bent.abduction, hand?.abduction));
      if (unmade > 0) strain = HUMAN_BEND_STRAIN_UNMADE + unmade;
    }
    return strain;
  };
}

/*
 * Original shortest normalized quaternion angle from rest, in degrees.
 */
function degrees(q: IAutoMovieQuaternion): number {
  return (
    (AutoMovieEngineQuaternion.angle(AutoMovieEngineQuaternion.normalize(q), AutoMovieEngineQuaternion.identity()) * 180) /
    Math.PI
  );
}

/*
 * Original signed turn about the rig axis, preserving the near-zero branch.
 */
function about(
  q: IAutoMovieQuaternion,
  axis: IAutoMovieVector3 | undefined,
): number {
  const n: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(q);
  const sign: number = n.w < 0 ? -1 : 1;
  const sine: number = Math.hypot(n.x, n.y, n.z);
  return axis === undefined || sine < 1e-9
    ? 0
    : ((AutoMovieEngineVector3.dot({ x: n.x, y: n.y, z: n.z }, axis) * sign) / sine) *
        ((2 * Math.atan2(sine, Math.abs(n.w)) * 180) / Math.PI);
}

/*
 * Original degree excess beyond the clinical range's reserved interior.
 */
function past(value: number, range: IPastRange | null | undefined): number {
  return range === null || range === undefined
    ? 0
    : Math.max(
        0,
        range.min +
          HUMAN_BEND_STRAIN_RESERVE * (range.max - range.min) -
          value,
        value -
          range.max +
          HUMAN_BEND_STRAIN_RESERVE * (range.max - range.min),
      );
}

type IPastRange = { min: number; max: number };
