import type { AutoMovieBodySide } from "../../skeleton";
import type { IAutoMovieHumanDentition } from "../face/IAutoMovieHumanDentition";

/**
 * Replace one crown on the resolved dental arch. The neck of the tooth
 * remains attached to its own jaw. The exposed centre line is a circular
 * arc in the plane of the tooth axis and the outward normal to the arch.
 */
export interface IAutoMovieHumanTusk {
  /**
   * Tooth slot on the wearer's own side, such as "lower.left.canine".
   * A missing tooth keeps its gap and reports the unavailable root.
   */
  readonly root: `${"upper" | "lower"}.${AutoMovieBodySide}.${keyof IAutoMovieHumanDentition.IQuadrant}`;

  /**
   * Arc length from the cervical line to the tip in millimetres.
   *
   * @exclusiveMinimum 0
   */
  readonly exposedLength: number;

  /**
   * Initial inclination from the crown axis towards the lips or cheek,
   * in degrees. Zero follows the measured emergence.
   *
   * @exclusiveMinimum -90
   * @exclusiveMaximum 90
   */
  readonly splay: number;

  /**
   * Total signed turn of the tangent along the arc, in degrees. Positive
   * bends towards the outside of the arch. Zero gives a straight tooth.
   *
   * @exclusiveMinimum -180
   * @exclusiveMaximum 180
   */
  readonly curvature: number;

  /**
   * Rate of narrowing at the neck relative to a cone. Zero starts with
   * parallel walls. One tapers linearly. Both finish at a point.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly taper: number;

  /**
   * Intended lip contact. "part" requests room for an exposed tooth.
   * Omission or "seal" asks for the lips to meet at rest.
   */
  readonly opening?: "part" | "seal";
}
