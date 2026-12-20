import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A round strap drawn taut round a convex part from one anchor to another: a
 * girth, a breast collar, a stirrup's leather.
 *
 * Both ends are read in `plane`, which cuts the part, and the strap passes the
 * cut on the side `toward`. It runs straight from an end to where it first
 * touches, round the cut, and straight on. An end that lies inside, or nearer to
 * the surface than the strap's centre does, starts at the nearest point of the
 * strap's way round. The anchors give its place, so no connection places it.
 *
 * It publishes `segments` straight bars of equal run from feature zero, each with
 * `+Y` toward `to`.
 *
 * OpenSim 7e60ab548bd7, `WrapEllipsoid.cpp` lines 535–550, illustrates
 * finding tangent points in a wrapping plane. MuJoCo da8449a12f4c,
 * `src/engine/engine_util_misc.c` lines 114–169, selects the winding of a
 * circular arc through a side point. Here the cut supplies the convex
 * boundary and `toward` selects which way the strap runs around it.
 */
export interface IAutoMovieModelShapeStrap {
  /** Discriminator. */
  type: "strap";

  /** The part it goes round: one convex cell, such as an `oval`. */
  round: string;

  /** A frame in the plane it lies in, which is square to the frame's `+Y`. */
  plane: IAutoMovieModelAnchor;

  /** The side of the part it passes on, along the model's axes. */
  toward: IAutoMovieVector3;

  /** Where it starts; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Where it ends; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /**
   * The strap's own radius, metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /**
   * Space left between the strap and the part, metres; none when absent.
   *
   * @minimum 0
   */
  gap?: number;

  /**
   * Straight bars along the run. Each publishes one numbered feature.
   *
   * @type uint32
   * @minimum 1
   * @maximum 10000
   */
  segments: number;

  /**
   * Ends the strap where it last touches the part instead of at `to`, for a free
   * run that a line or another part continues.
   */
  loose?: boolean;
}
