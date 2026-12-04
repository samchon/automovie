import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanLegCrotchRoot,
  IAutoMovieHumanLimbRootStrip,
} from "@automovie/interface";

import * as implementation from "../internal/leg/humanLegCrotchRoot";

/**
 * The crotch ring a leg takes: the trunk owns the bottom ring, and the leg
 * takes the arc of it that is its own, with the trunk's jet down across it,
 * which the leg's root strip copies (`AutoMovieHumanLimbRootStrip`).
 *
 * The arc runs from the front pinch round the outside to the rear pinch, and
 * the slit between the thighs closes it, its corners rounded
 * ({@link AutoMovieHumanLegCrotchFillet}). On the open arc the jet is the
 * trunk's own. Within the event join's taper of each pinch the trunk's jet is
 * its fold opening, which the rounded corner and the slit do not share, so
 * there the jet turns to the slit's, straight down with no curvature, by the
 * quintic smoothstep of the distance from the pinch.
 *
 * Owner: the trunk. Neighbour: the leg.
 */
export namespace AutoMovieHumanLegCrotchRoot {
  /**
   * Step of the one-sided differences of the trunk at its bottom ring, mm:
   * three steps span under a millimetre, inside the trunk's last station span,
   * where its station spline is one cubic.
   */
  export const TRUNK_STEP = implementation.TRUNK_STEP;

  /**
   * The corner's size at the ring, in the leg's control pitches: two, the
   * narrowest turn its controls carry.
   */
  export const CORNER = implementation.CORNER;

  /**
   * The trunk and the arcs of its bottom ring a leg takes.
   *
   * @param calibration Calibration holding `trunk` and its downward event.
   * @param side The leg's side.
   */
  export function arcs(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
  ): IAutoMovieHumanLegCrotchRoot.IArcs {
    return implementation.arcs(calibration, side);
  }

  /** Phases along an arc, both ends included. */
  export function phases(from: number, to: number): number[] {
    return implementation.phases(from, to);
  }

  /**
   * The arc of the trunk's bottom ring that a leg takes, world, in its own
   * phase order.
   */
  export function ring(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
  ): AutoMovieVector3Tuple[] {
    return implementation.ring(calibration, side);
  }

  /**
   * The crotch ring a leg takes, with the trunk's own jet along it.
   *
   * @param calibration Calibration holding `trunk` and the event.
   * @param side The leg's side.
   * @param sign 1 for the left leg, -1 for the right's reflection.
   * @param centre Centre the ring's phases are read about, `[x, z]`: the law's
   *   own last centre.
   */
  export function of(
    calibration: IAutoMovieHumanBodyCalibration,
    side: "left" | "right",
    sign: 1 | -1,
    centre: IAutoMovieHumanLegCrotchRoot.OfCentre,
  ): IAutoMovieHumanLegCrotchRoot.IRoot {
    return implementation.of(calibration, side, sign, centre);
  }

  /**
   * The strip's start at each of the leg's phases: the rounded ring's point
   * with the trunk's jet down across it, turned to the slit's straight fall
   * within the event join's taper of each pinch.
   *
   * @param root The crotch ring the leg takes.
   * @returns One jet per leg phase, per mm of station down.
   */
  export function start(
    root: IAutoMovieHumanLegCrotchRoot.IRoot,
  ): IAutoMovieHumanLimbRootStrip.IJet[] {
    return implementation.start(root);
  }
}
