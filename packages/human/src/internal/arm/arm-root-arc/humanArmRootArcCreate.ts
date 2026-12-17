import { AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanArmRootArc,
  IAutoMovieHumanDeltoidCap,
  IAutoMovieHumanTrunkAssembly,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_KNOT } from "../../trunk/trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_GUIDES_SHARE } from "../../trunk/trunk-guides/HUMAN_TRUNK_GUIDES_SHARE";
import { humanTrunkGuidesJet } from "../../trunk/trunk-guides/humanTrunkGuidesJet";
import { humanTrunkQuadrantPhase } from "../../trunk/trunk-quadrant/humanTrunkQuadrantPhase";
import { humanTrunkQuadrantSector } from "../../trunk/trunk-quadrant/humanTrunkQuadrantSector";
import { humanTrunkQuadrantSquare } from "../../trunk/trunk-quadrant/humanTrunkQuadrantSquare";
import { humanArmRootOvalCurvature } from "../arm-root-oval/humanArmRootOvalCurvature";
import { HUMAN_ARM_ROOT_ARC_CROSS } from "./HUMAN_ARM_ROOT_ARC_CROSS";
import { HUMAN_ARM_ROOT_ARC_QUARTER } from "./HUMAN_ARM_ROOT_ARC_QUARTER";

/**
 * The arc at a height.
 *
 * @param s The torso's section at the height.
 * @param oval The arm's ellipse there.
 * @param extreme The lateral extreme's place, mm: the outline's value.
 * @param torso The torso's weight, 1 at the vault and 0 where the arm has merged.
 * @returns The arc.
 */
export function humanArmRootArcCreate(
  s: IAutoMovieHumanTrunkSection,
  oval: IAutoMovieHumanDeltoidCap.IOval,
  extreme: number,
  torso: number,
): IAutoMovieHumanArmRootArc {
  const own: number =
    s.posterior ?? HUMAN_TRUNK_GUIDES_SHARE.posteriorAxillary;
  const anterior: number =
    torso * s.anterior +
    (1 -
      torso) * share(s, "front", oval.x + HUMAN_ARM_ROOT_ARC_CROSS * oval.rx);
  const posterior: number =
    torso * own +
      (1 -
      torso) * share(s, "back", oval.x - HUMAN_ARM_ROOT_ARC_CROSS * oval.rx);
  const A: IAutoMovieArcLengthJet = humanTrunkGuidesJet("anteriorAxillary", {
    ...s,
    anterior,
  });
  const P: IAutoMovieArcLengthJet = humanTrunkGuidesJet("posteriorAxillary", {
    ...s,
    posterior,
  });
  const L: IAutoMovieArcLengthJet = {
    point: [oval.x + oval.skew, extreme],
    tangent: [-1, 0],
    curvature: [0, -humanArmRootOvalCurvature(oval)],
  };
  const spanFront: number = humanTrunkQuadrantPhase(
    HUMAN_TRUNK_GUIDES_KNOT.midAxillary -
      HUMAN_TRUNK_GUIDES_KNOT.anteriorAxillary,
  );
  const spanBack: number = humanTrunkQuadrantPhase(
    HUMAN_TRUNK_GUIDES_KNOT.posteriorAxillary -
      HUMAN_TRUNK_GUIDES_KNOT.midAxillary,
  );
  const lengthFront: number = HUMAN_ARM_ROOT_ARC_QUARTER *
    chord(A.point, L.point);
  const lengthBack: number = HUMAN_ARM_ROOT_ARC_QUARTER *
    chord(L.point, P.point);

  return {
    anterior,
    posterior,
    torso,
    guides: [A, L, P],
    rates: [lengthFront / spanFront, lengthBack / spanBack],
    front: (
      speeds: readonly [number, number],
    ): IAutoMovieHumanTrunkAssembly.Sector =>
      sector(
        A,
        L,
        HUMAN_TRUNK_GUIDES_KNOT.anteriorAxillary,
        HUMAN_TRUNK_GUIDES_KNOT.midAxillary,
        speeds,
      ),
    back: (
      speeds: readonly [number, number],
    ): IAutoMovieHumanTrunkAssembly.Sector =>
      sector(
        L,
        P,
        HUMAN_TRUNK_GUIDES_KNOT.midAxillary,
        HUMAN_TRUNK_GUIDES_KNOT.posteriorAxillary,
        speeds,
      ),
  };
}

/**
 * The largest lateral share a crossing takes: the quadrant's slope runs to infinity at the widest point.
 */
const LIMIT: number = 0.985;

/**
 * The lateral share of a torso quadrant at a forward place: the share at
 * which the quadrant passes through it, kept clear of the widest point.
 * Parameter s: The section.
 * Parameter side: The quadrant.
 * Parameter x: Forward place, mm.
 * Returns: The lateral share.
 */
function share(
  s: IAutoMovieHumanTrunkSection,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  x: number,
): number {
  const xi: number = Math.min(
    1,
    Math.max(
      0,
      side === "front"
        ? (x - s.middle) / (s.front - s.middle)
        : (s.middle - x) / (s.middle - s.back),
    ),
  );
  const n: number = humanTrunkQuadrantSquare(s, side);

  return Math.min(
    LIMIT,
    AutoMovieCoreMath.pow(1 - AutoMovieCoreMath.pow(xi, n), 1 / n),
  );
}

/**
 * Distance between two section points.
 * Parameter a: One point `[x, z]`.
 * Parameter b: The other.
 * Returns: The distance, mm.
 */
function chord(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);
}

/**
 * One sector between two of the arc's guides.
 * Parameter a: The first guide's jet.
 * Parameter b: The second guide's jet.
 * Parameter k0: The first guide's knot.
 * Parameter k1: The second guide's knot.
 * Parameter speeds: The two guides' speeds, mm per radian.
 * Returns: The sector as a function of phase.
 */
function sector(
  a: IAutoMovieArcLengthJet,
  b: IAutoMovieArcLengthJet,
  k0: number,
  k1: number,
  speeds: readonly [number, number],
): IAutoMovieHumanTrunkAssembly.Sector {
  return (t: number): [number[], number[], number[]] =>
    humanTrunkQuadrantSector(
      a,
      b,
      humanTrunkQuadrantPhase(k0),
      humanTrunkQuadrantPhase(k1),
      speeds,
      t,
      null,
    );
}
