import type {
  AutoMovieScalarJet2,
  IAutoMovieArcLengthJet,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
} from "@automovie/interface";

import { HUMAN_TRUNK_QUADRANT_ORDER } from "../../../internal/trunk/trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkQuadrant } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrant";
import { humanTrunkQuadrantArclength } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantArclength";
import { humanTrunkQuadrantBase } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantBase";
import { humanTrunkQuadrantBetween } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantBetween";
import { humanTrunkQuadrantDepth } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantDepth";
import { humanTrunkQuadrantFold } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantFold";
import { humanTrunkQuadrantOnMidline } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantOnMidline";
import { humanTrunkQuadrantOnQuadrant } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantOnQuadrant";
import { humanTrunkQuadrantOnWidest } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantOnWidest";
import { humanTrunkQuadrantPhase } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantPhase";
import { humanTrunkQuadrantReflect } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantReflect";
import { humanTrunkQuadrantSector } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantSector";
import { humanTrunkQuadrantSquare } from "../../../internal/trunk/trunk-quadrant/humanTrunkQuadrantSquare";

/**
 * The shared mathematics of the trunk's section pieces: the quadrant rule the
 * guides stand on, the jets of a guide on it, the sector arc between two
 * guides and the reflection of the canonical left side.
 *
 * A section's left half runs from the front midline (phase 0) round the
 * body's left (+z) to the back midline (phase pi). In normalised quadrant
 * coordinates `zeta = z / width` and `xi = (x - middle) / depth`, the front
 * and the back quadrant each lie on `zeta^n + xi^n = 1`. The guides stand on
 * that curve at fixed lateral shares and own its point, tangent and
 * curvature there; at the midlines and at the widest point, where a quadrant
 * with n > 2 has no curvature, a guide takes the osculating parabola's
 * through its next guide instead, so no guide flattens into a stripe. A
 * sector between two guides is the quintic Hermite of their two jets, so it
 * meets both with their curvature (G2). Section vectors are `[x, z]` in
 * calibration millimetres.
 */
export namespace AutoMovieHumanTrunkQuadrant {
  /** Control points of the trunk's sections. */
  export const ORDER = HUMAN_TRUNK_QUADRANT_ORDER;

  /**
   * The normalised quadrant `xi(zeta) = (1 - zeta^n)^(1/n)` with its first
   * and second derivatives in zeta.
   *
   * @param zeta Lateral share of the half width, clamped just inside [0, 1).
   * @param n Squareness.
   * @returns `[xi, d xi / d zeta, d2 xi / d zeta2]`.
   */
  export function quadrant(zeta: number, n: number): AutoMovieScalarJet2 {
    return humanTrunkQuadrant(zeta, n);
  }

  /**
   * Depth of a side from the widest point.
   *
   * @param s The section.
   * @param side The quadrant.
   * @returns The depth, mm.
   */
  export function depth(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
  ): number {
    return humanTrunkQuadrantDepth(s, side);
  }

  /**
   * Squareness of a side.
   *
   * @param s The section.
   * @param side The quadrant.
   * @returns The exponent n.
   */
  export function square(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
  ): number {
    return humanTrunkQuadrantSquare(s, side);
  }

  /**
   * The base point of a side at a lateral share, before the displacements.
   *
   * @param s The section.
   * @param side The quadrant.
   * @param zeta Lateral share of the half width.
   * @returns The point `[x, z]`, mm.
   */
  export function base(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
    zeta: number,
  ): IAutoMovieHumanTrunkQuadrant.BaseResult {
    return humanTrunkQuadrantBase(s, side, zeta);
  }

  /**
   * The displacement of a side at a lateral place with its z derivatives.
   *
   * @param s The section.
   * @param side The quadrant.
   * @param z Lateral place, mm.
   * @returns `[f, f_z, f_zz]`, mm.
   */
  export function fold(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
    z: number,
  ): AutoMovieScalarJet2 {
    return humanTrunkQuadrantFold(s, side, z);
  }

  /**
   * The jet of a guide standing on a side's quadrant at an interior lateral
   * share, by arclength, in the direction of rising phase (front: z rising;
   * back: z falling).
   *
   * @param s The section.
   * @param side The quadrant.
   * @param zeta Lateral share of the guide.
   * @param folded Whether the displacement is added.
   * @returns The jet `(point, tangent, curvature vector)`.
   */
  export function onQuadrant(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
    zeta: number,
    folded: boolean | undefined = undefined,
  ): IAutoMovieArcLengthJet {
    return humanTrunkQuadrantOnQuadrant(s, side, zeta, folded);
  }

  /**
   * The jet at a midline: the point at zeta 0, the tangent across the
   * midline and the curvature of the parabola through the next guide, the
   * displacement's curvature added.
   *
   * @param s The section.
   * @param side The quadrant.
   * @param next Lateral share of the next guide.
   * @param folded Whether the displacement is added.
   * @returns The jet.
   */
  export function onMidline(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
    next: number,
    folded: boolean | undefined = undefined,
  ): IAutoMovieArcLengthJet {
    return humanTrunkQuadrantOnMidline(s, side, next, folded);
  }

  /**
   * The jet at the widest point: the tangent runs toward the back, and the
   * curvature is the mean of the two quadrants' parabolas through the guides
   * either side of it, each in world terms, so both flank sectors share it.
   *
   * @param s The section.
   * @param before Lateral share of the guide in front of the widest point.
   * @param after Lateral share of the guide behind it.
   * @returns The jet.
   */
  export function onWidest(
    s: IAutoMovieHumanTrunkSection,
    before: number,
    after: number,
  ): IAutoMovieArcLengthJet {
    return humanTrunkQuadrantOnWidest(s, before, after);
  }

  /**
   * Arclength of a side's base quadrant between two lateral shares, as a
   * polyline of 128 chords crowded toward the widest point, where the
   * quadrant's slope in zeta runs to infinity.
   *
   * @param s The section.
   * @param side The quadrant.
   * @param from Lateral share at one end.
   * @param to Lateral share at the other.
   * @returns The length, mm.
   */
  export function arclength(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
    from: number,
    to: number,
  ): number {
    return humanTrunkQuadrantArclength(s, side, from, to);
  }

  /**
   * Phase of a knot.
   *
   * @param knot Knot index of the 256-control section.
   * @returns The phase, radians.
   */
  export function phase(knot: number): number {
    return humanTrunkQuadrantPhase(knot);
  }

  /**
   * The jet of a sector at a phase: the quintic Hermite between its two
   * guides' jets over the phases `[t0, t1]`, each end leaving at its guide's
   * speed, plus a displacement along x given as a function of z, per radian.
   *
   * @param a Guide at `t0`, its jet without the displacement.
   * @param b Guide at `t1`, likewise.
   * @param t0 Phase of the first guide.
   * @param t1 Phase of the second guide.
   * @param speeds Each end's speed, mm per radian of phase.
   * @param t Phase, radians, between `t0` and `t1`.
   * @param shift Displacement along x by z, `[f, f_z, f_zz]`, already signed for the side; null for none.
   * @returns `[point, first derivative, second derivative]` in `[x, z]`.
   */
  export function sector(
    a: IAutoMovieArcLengthJet,
    b: IAutoMovieArcLengthJet,
    t0: number,
    t1: number,
    speeds: IAutoMovieHumanTrunkQuadrant.SectorSpeeds,
    t: number,
    shift: IAutoMovieHumanTrunkQuadrant.SectorShift,
  ): IAutoMovieHumanTrunkQuadrant.SectorResult {
    return humanTrunkQuadrantSector(a, b, t0, t1, speeds, t, shift);
  }

  /**
   * The sector of the canonical left side between two guides as a function
   * of phase, the displacement carried along when the sector lies where it
   * acts.
   *
   * @param s The section's measures.
   * @param side The quadrant the sector lies on.
   * @param a Jet of the guide at the sector's start, without the displacement.
   * @param b Jet of the guide at its end, without the displacement.
   * @param knots Knots of the two guides.
   * @param speeds Speeds of the two guides, mm per radian.
   * @param folded Whether the displacement acts on the sector.
   * @returns The sector's jet at a phase.
   */
  export function between(
    s: IAutoMovieHumanTrunkSection,
    side: IAutoMovieHumanTrunkQuadrant.Side,
    a: IAutoMovieArcLengthJet,
    b: IAutoMovieArcLengthJet,
    knots: IAutoMovieHumanTrunkQuadrant.BetweenKnots,
    speeds: IAutoMovieHumanTrunkQuadrant.BetweenSpeeds,
    folded: boolean,
  ): IAutoMovieHumanTrunkQuadrant.BetweenResult {
    return humanTrunkQuadrantBetween(s, side, a, b, knots, speeds, folded);
  }

  /**
   * A section jet of the canonical left side reflected onto the right (rule
   * J6): z negated and the direction of travel reversed, so the right half
   * keeps the ring's outward orientation.
   *
   * @param jet A left guide's jet.
   * @returns The right guide's jet.
   */
  export function reflect(jet: IAutoMovieArcLengthJet): IAutoMovieArcLengthJet {
    return humanTrunkQuadrantReflect(jet);
  }
}
