import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmTube,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { humanArmTubeControls } from "../../internal/arm/arm-tube/humanArmTubeControls";
import { humanArmTubePrepare } from "../../internal/arm/arm-tube/humanArmTubePrepare";

/**
 * The arm's tube: about the axis, in the plane square to the walk at each
 * walk length `s`, the skin's radius at the section angle `theta` is
 *
 * ```text
 * r(s, theta) = K(s) (rho(s, theta) + sum of reliefs d(s, theta))
 * ```
 *
 * with `rho` the polar sector section of the guides' and sectors' channels at
 * `s` (`AutoMovieGeometryPolarSector`), the reliefs windows in `(s, theta)`
 * whose height, slope and curvature vanish at their edges, and `K(s)` the
 * scale that makes the section's hull, a taut tape, measure the girth the
 * span law asks for at `s`. So a girth input is honoured at its site on this
 * very surface, reliefs included. The angle runs from forward across the bone
 * (`f`, the world's +X with the walk's heading taken out) toward `g = h x f`,
 * lateral on the left side.
 */
export namespace AutoMovieHumanArmTube {
  /** A tube with surface readers bound to a station or phase before sampling. */
  export interface ITube extends IAutoMovieHumanArmTube.ITube {
    /** Bind an arclength station in millimetres and read by phase in radians. */
    prepareStation(s: number): (theta: number) => AutoMovieVector3Tuple;
    /** Bind a phase in radians and read by arclength station in millimetres. */
    preparePhase(theta: number): (s: number) => AutoMovieVector3Tuple;
  }

  /**
   * Prepare a normalized tube and its unit hulls for successive girth laws.
   *
   * @param axis The walk.
   * @param shape Normalised section at a walk length.
   * @param reliefs Windows over `(s, theta)`, heights in shares of the scale.
   * @param from First walk length the scale is solved at; held before it.
   * @param to Last walk length the scale is solved at; held past it.
   * @returns The tube for a target girth law in millimetres by walk length.
   */
  export function prepare(
    axis: IAutoMovieHumanArmAxis.IAxis,
    shape: IAutoMovieHumanArmTube.BuildShape,
    reliefs: readonly IAutoMovieLoftRelief[],
    from: number,
    to: number,
  ): (target: IAutoMovieHumanArmTube.BuildTarget) => ITube {
    return humanArmTubePrepare(axis, shape, reliefs, from, to);
  }

  /**
   * The world control points of the tube's own section at a walk length, a
   * uniform periodic cubic B-spline of `count` control points in the phase
   * `theta`, assembled from its guides and sectors
   * (`AutoMovieHumanSeamKnot.assemble`): each guide, at the knot of its
   * angle, writes its published jet (point, tangent, curvature) exactly, and
   * each sector's own knots come from its curve.
   *
   * @param count Control points, a multiple of the guides' count.
   */
  export function controls(
    tube: IAutoMovieHumanArmTube.ITube,
    s: number,
    count: number,
  ): AutoMovieVector3Tuple[] {
    return humanArmTubeControls(tube, s, count);
  }
}
