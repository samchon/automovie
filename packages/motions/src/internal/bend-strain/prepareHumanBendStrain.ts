import {
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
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

import { HUMAN_BEND_STRAIN_RESERVE } from "./HUMAN_BEND_STRAIN_RESERVE";
import { HUMAN_BEND_STRAIN_UNMADE } from "./HUMAN_BEND_STRAIN_UNMADE";
import type { IHumanBendChain } from "../../compose/internal/IHumanBendChain";
import type { IHumanBendSearchAngles } from "../../compose/internal/IHumanBendSearchAngles";
import type { IHumanBendStrainHalves } from "./IHumanBendStrainHalves";
import type { IHumanBendStrainHand } from "./IHumanBendStrainHand";
import { humanBendStrainHalf } from "./humanBendStrainHalf";
import { humanBendStrainHalvesOf } from "./humanBendStrainHalvesOf";
import { humanBendStrainHandOf } from "./humanBendStrainHandOf";
import { humanBendStrainShare } from "./humanBendStrainShare";

/*
 * The strain of an elbow place on a prepared chain.
 * Parameter chain: The prepared chain.
 * Parameter body: The body, for the hand's range.
 * Parameter side: The arm.
 * Parameter neutral: The hanging arm's shoulder angles; null leaves the shoulder's
 * strain at 0.
 * Parameter lowerAxes: The lower arm's axes.
 * Returns: At the hand's world rotation, when its turn counts as strain, the
 * strain of the shoulder's clinical angles and the lower arm's world rotation,
 * read only with a hand rotation.
 */
export function prepareHumanBendStrain(
  chain: IHumanBendChain,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  neutral: IHumanBendSearchAngles | null,
  lowerAxes: IAutoMovieJointAxes,
): (
  rotation: IAutoMovieQuaternion | undefined,
) => (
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
  const bone: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const bending:
    | ((q: IAutoMovieQuaternion) => IHumanBendSearchAngles)
    | undefined =
    handAxes === undefined
      ? undefined
      : AutoMovieEngineKinematics.prepareDecomposeJointRotation(
          handAxes,
          side === "left"
            ? AutoMovieEngineHumanoidRestFrame.leftHand
            : AutoMovieEngineHumanoidRestFrame.rightHand,
          { bone, constraint: hand },
        );
  const splits: (q: IAutoMovieQuaternion) => IAutoMovieSwingTwistResult =
    AutoMovieEngineMath.prepareDecomposeSwingTwist(lowerAxes.twist);
  const about: (q: IAutoMovieQuaternion) => number = prepareAbout(
    lowerAxes.twist,
  );
  const pastTwist: (value: number) => number = preparePast(
    prepared.lowerDomain.constraint?.twist,
  );
  const pastFlexion: (value: number) => number = preparePast(hand?.flexion);
  const pastAbduction: (value: number) => number = preparePast(hand?.abduction);
  const shoulder: (u: IHumanBendSearchAngles) => number =
    neutral === null
      ? (): number => 0
      : (u: IHumanBendSearchAngles): number =>
          humanBendStrainShare(u.flexion - neutral.flexion, halves[0]) +
          humanBendStrainShare(u.abduction - neutral.abduction, halves[1]) +
          humanBendStrainShare(u.twist - neutral.twist, halves[2]);
  return (
    rotation: IAutoMovieQuaternion | undefined,
  ): ((
    u: IHumanBendSearchAngles,
    lowerWorld: () => IAutoMovieQuaternion,
  ) => number) => {
    if (rotation === undefined) return shoulder;
    return (
      u: IHumanBendSearchAngles,
      lowerWorld: () => IAutoMovieQuaternion,
    ): number => {
      // The canonical rig rests unrotated, so the hand's rotation in the
      // forearm's frame is the turn the forearm and the wrist share.
      const split: IAutoMovieSwingTwistResult = splits(
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(lowerWorld()),
            rotation,
          ),
        ),
      );
      const strain: number =
        shoulder(u) +
        (humanBendStrainShare(degrees(split.twist), forearm) +
          humanBendStrainShare(degrees(split.swing), wrist));
      // A turn the forearm and the wrist cannot make leaves the hand off its
      // rotation, so such a place ranks behind every place that makes it.
      // Each turn is read signed, since a wrist's range is not symmetric
      // about its rest: the forearm's about its own axis, the wrist's as
      // the clinical angles of its joint (the engine's decomposition on the
      // hand's own chart), whose signs name the same motion on either hand,
      // where a sign read about a rig axis is the other hand's opposite.
      const bent: IHumanBendSearchAngles | undefined = bending?.(
        AutoMovieEngineQuaternion.normalize(split.swing),
      );
      const unmade: number =
        pastTwist(about(split.twist)) +
        (bent === undefined
          ? 0
          : pastFlexion(bent.flexion) + pastAbduction(bent.abduction));
      return unmade > 0 ? HUMAN_BEND_STRAIN_UNMADE + unmade : strain;
    };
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
function prepareAbout(
  axis: IAutoMovieVector3 | undefined,
): (q: IAutoMovieQuaternion) => number {
  if (axis === undefined) return (): number => 0;
  return (q: IAutoMovieQuaternion): number => {
    const n: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(q);
    const sign: number = n.w < 0 ? -1 : 1;
    const sine: number = Math.hypot(n.x, n.y, n.z);
    return sine < 1e-9
      ? 0
      : ((AutoMovieEngineVector3.dot({ x: n.x, y: n.y, z: n.z }, axis) *
          sign) /
          sine) *
          ((2 * Math.atan2(sine, Math.abs(n.w)) * 180) / Math.PI);
  };
}

/*
 * Original degree excess beyond the clinical range's reserved interior.
 */
function preparePast(
  range: IPastRange | null | undefined,
): (value: number) => number {
  if (range === null || range === undefined) return (): number => 0;
  const { max }: IPastRange = range;
  const reserve: number = HUMAN_BEND_STRAIN_RESERVE * (max - range.min);
  const low: number = range.min + reserve;
  return (value: number): number =>
    Math.max(0, low - value, value - max + reserve);
}

type IPastRange = { min: number; max: number };
