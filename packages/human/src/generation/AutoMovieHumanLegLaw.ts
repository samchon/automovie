import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanLegAxis,
  IAutoMovieHumanLegConstruction,
  IAutoMovieHumanLegLaw,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import * as implementation from "../internal/leg/humanLegLaw";

/**
 * The former fitted law of the leg's section, kept as it was while the
 * pieces that replace it are built and verified: the prior's area-normalized
 * radial shape, a log-radius profile shifted through the ankle ring's radius
 * and the calf, knee and thigh tapes, and a centre line, all in leg fractions
 * between the two rings.
 *
 * Between its ends a section at leg fraction u, 0 at the ankle and 1 at the
 * crotch, is `C(u) + R(u) rho(u, theta)` in its bone's plane. `rho` is the
 * prior's area-normalized radial shape; `R` the prior's log-radius profile in
 * leg lengths, shifted through the ankle ring's radius and the three tapes (a
 * tape's radius is solved against the hull of the prior section it wraps);
 * `C` the prior's centre line, forward by the prior's forward curve and
 * laterally by a line in the leg's length, the hip tape and the
 * masculine-feminine control, the thigh leaning onto the crotch ring's place
 * and the two thighs' inner edges meeting at the midline and not passing it.
 * The ankle ring's difference from the law fades into the leg over its reach.
 *
 * This file is removed when the spans replace the law (the plan's pieces 7 to
 * 13); until then the fractions below are the law's, not landmarks.
 */
export namespace AutoMovieHumanLegLaw {
  /**
   * Last fraction the law holds alone; over the rest the leg hands over to the
   * crotch ring, a rise of some 60 mm on a body of average height.
   */
  export const LAST_INTERIOR = implementation.LAST_INTERIOR;

  /** Softness of the thighs' contact at the midline, mm. */
  export const CONTACT = implementation.CONTACT;

  /** Fraction over which the ankle ring's difference from the law fades. */
  export const ANKLE_REACH = implementation.ANKLE_REACH;

  /** Fraction where the thigh starts to lean onto the crotch ring's place. */
  export const THIGH_FROM = implementation.THIGH_FROM;

  /** Reach under the crotch ring over which the leg hands over to it. */
  export function reachOf(family: IAutoMovieHumanLegLaw.IFamily): number {
    return implementation.reachOf(family);
  }

  /** Read the neighbours' keys and solve this person's radius correction. */
  export function prepare(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
    sign: 1 | -1,
    inputs: IAutoMovieHumanLegConstruction.IInputs,
  ): IAutoMovieHumanLegLaw.IFamily {
    return implementation.prepare(calibration, side, sign, inputs);
  }

  /** Mean height of a ring. */
  export function level(ring: readonly AutoMovieVector3Tuple[]): number {
    return implementation.level(ring);
  }

  /** The ankle centre ahead of the origin, calibration mm. */
  export function forward(
    inputs: IAutoMovieHumanLegConstruction.IInputs,
  ): number {
    return implementation.forward(inputs);
  }

  /** The axis's lateral curves, one per term of the prior's line. */
  export function axisCurves(): IAutoMovieNaturalCubicSpline[] {
    return implementation.axisCurves();
  }

  /** The axis's place off the midline at fraction u, calibration mm. */
  export function lateral(
    axis: IAutoMovieNaturalCubicSpline[],
    u: number,
    length: number,
    inputs: IAutoMovieHumanLegConstruction.IInputs,
  ): number {
    return implementation.lateral(axis, u, length, inputs);
  }

  /** The prior's finest knot pitch, in leg lengths. */
  export function coarsest(): number {
    return implementation.coarsest();
  }

  /** Radii of the area-normalized prior shape at uniform phases. */
  export function unit(
    shape: IAutoMovieNaturalCubicSpline[],
    u: number,
  ): number[] {
    return implementation.unit(shape, u);
  }

  /** The law's centre and radii at fraction u, canonical frame. */
  export function prepareBare(
    family: IAutoMovieHumanLegLaw.IFamily,
  ): (u: number) => IAutoMovieHumanLegLaw.IBare {
    return implementation.prepareBare(family);
  }

  /**
   * World points of the law's section at station s, canonical: in the bone's
   * plane when a frame is given, about the prior's centre at that height, with
   * the ankle ring's difference fading in. Without a frame, the horizontal
   * section at that height.
   */
  export function preparePoints(
    family: IAutoMovieHumanLegLaw.IFamily,
  ): (s: number, frame: IAutoMovieHumanLegAxis.IFrame | null) => AutoMovieVector3Tuple[] {
    return implementation.preparePoints(family);
  }
}
