import { AutoMovieEngineHumanoidRestFrame, AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEngineMath, AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import type { IHumanBendSearchAngles } from "./AutoMovieMotionHumanBendSearch";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendStrainHand } from "./IHumanBendStrainHand";
import type { IHumanBendStrainHalves } from "./IHumanBendStrainHalves";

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
  const forearm: number | null = half(
    prepared.lowerDomain.constraint?.twist ?? null,
  );
  const wristOf: IHumanBendStrainHand =
    humanBendStrainHandOf(chain, body, side);
  const hand: IAutoMovieJointConstraint | null = wristOf.range;
  const wrist: number | null = half(hand?.flexion ?? null);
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
 * The strain of an elbow place that `AutoMovieMotionHumanBendSearch` ranks
 * places by, the terms `AutoMovieMotionHumanBend.solve` states: the shoulder's
 * angles from the hanging arm's, each over half its range, squared, and with a
 * hand rotation the forearm's and the wrist's shares of the turn the hand asks,
 * a place whose turn they cannot make ranking behind every place that makes
 * it.
 */
/*
 * A certified lower bound of the strain `of` reads, from the shoulder's
 * angles alone, for a search that reads the hand's costly share only where
 * the bound cannot decide a comparison (`hingedSwivelAhead`'s deferred
 * deviation).
 * Parameter chain: The prepared chain.
 * Parameter rotation: The hand's world rotation; absent, the strain is the
 * shoulder's share alone and nothing is deferred.
 * Parameter neutral: The hanging arm's shoulder angles; null leaves the
 * shoulder's strain at 0.
 * Returns: The bound of a place from its shoulder angles, or null where the
 * hand's turn adds no strain.
 */
export function humanBendStrainLeast(
  chain: IHumanBendChain,
  rotation: IAutoMovieQuaternion | undefined,
  neutral: IHumanBendSearchAngles | null,
): ((u: IHumanBendSearchAngles) => number) | null {
  if (rotation === undefined) return null;
  const halves: IHumanBendStrainHalves = humanBendStrainHalvesOf(chain.prepared.upperDomain.constraint);
  return (u: IHumanBendSearchAngles): number =>
    Math.min(
      neutral === null
        ? 0
        : humanBendStrainShare(u.flexion - neutral.flexion, halves[0]) +
            humanBendStrainShare(u.abduction - neutral.abduction, halves[1]) +
            humanBendStrainShare(u.twist - neutral.twist, halves[2]),
      HUMAN_BEND_STRAIN_UNMADE,
    );
}

/*
 * The strain from which a place counts as leaving the hand's turn unmade;
 * every made place strains less.
 */
export const HUMAN_BEND_STRAIN_UNMADE: number = 1e6;

/*
 * The hand's range and axes, as the strain reads them.
 * Parameter chain: The prepared chain.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The range and the axes.
 */
export function humanBendStrainHandOf(
  chain: IHumanBendChain,
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IHumanBendStrainHand {
  return {
    range: AutoMovieEngineKinematics.getConstraint(
      `${side}Hand`,
      readHumanBone(body, `${side}Hand`)?.constraint ?? null,
    ),
    axes: chain.axes[`${side}Hand`],
  };
}

/*
 * The shoulder's half ranges the strain divides by.
 * Parameter range: The upper arm's range of motion, or null.
 * Returns: Each axis's half width, degrees, or null.
 */
export function humanBendStrainHalvesOf(range: IAutoMovieJointConstraint | null): IHumanBendStrainHalves {
  return [
    half(range?.flexion ?? null),
    half(range?.abduction ?? null),
    half(range?.twist ?? null),
  ];
}

/*
 * The share of a range kept free at each end when a hand's turn is judged
 * (provisional): the place is solved once while the region then moves with
 * the head, so a turn that ends on a limit is lost a moment later.
 */
export const HUMAN_BEND_STRAIN_RESERVE: number = 0.1;

/*
 * The squared share of a clinical range a departure takes, the term the
 * strain sums; a fixed axis contributes nothing.
 * Parameter value: The departure from the hanging arm's angle, degrees.
 * Parameter of: The axis's half range, degrees, or null for a fixed axis.
 * Returns: The unitless square.
 */
export function humanBendStrainShare(value: number, of: number | null): number {
  return of === null ? 0 : (value / of) ** 2;
}

/*
 * Half the width of a range, degrees, or null for an axis that does not move.
 * Parameter range: The axis's range.
 * Returns: Half its width, or null.
 */
function half(range: IHalfRange | null): number | null {
  return range === null || range.max <= range.min
    ? null
    : (range.max - range.min) / 2;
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

/*
 * The record of `IPastRange`'s site.
 */
type IPastRange = { min: number; max: number };

/*
 * The record of `IHalfRange`'s site.
 */
type IHalfRange = { min: number; max: number };
