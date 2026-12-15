import type {
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanToePart,
} from "@automovie/interface";

import { humanToePartCreate } from "../../../internal/digit/toe-part/humanToePartCreate";
import { humanToePartDefine } from "../../../internal/digit/toe-part/humanToePartDefine";
import { humanToePartSource } from "../../../internal/digit/toe-part/humanToePartSource";

/**
 * Toe skin from foot-axis observations, with parallel source section planes.
 * The retained across means and breadth gaps were measured in that foot
 * frame, not in planes normal to a toe bone. Its plan-affine centre may drift across the
 * foot while the fixed plane owns those original measurements. Station is
 * foot-along distance, so every point of a section has that same foot-along
 * coordinate, including a cap whose centre path is oblique.
 */
export namespace AutoMovieHumanToePart {
  /**
   * Build the actual toe source and production AST in its observation frame.
   */
  export function create(
    input: IAutoMovieHumanToePart.IInput,
  ): IAutoMovieHumanSourceRealization {
    return humanToePartCreate(input);
  }

  /**
   * Prepare the actual original once, leaving realization to the caller.
   */
  export function define(
    input: IAutoMovieHumanToePart.IInput,
  ): IAutoMovieHumanToePart.IDefinition {
    return humanToePartDefine(input);
  }

  /**
   * Declare the actual plan-affine origin and explicit height source without
   * running any section or loft. Intermediate generating points name stations
   * on that horizontal line and the identical supplied height curve. That
   * vertical original owns its named station clock; world-point projection
   * validates construction roundoff and never supplies a replacement end.
   * their mismatch may only be binary64 coordinate-construction roundoff,
   * admitted here within 64 EPSILON times the coordinate/length scale.
   * The factor is an engineering roundoff policy: the current generating
   * affine combinations take fewer than twenty basic roundings per
   * coordinate, and projection/reconstruction adds roughly twenty more.
   * Sixty-four leaves conservative headroom for the norm and unit bridge;
   * it is not an interval error certificate or an anatomical tolerance.
   * Degenerate/ill-conditioned input may still be refused. A failed
   * premise returns its unavailable-source diagnostic without moving points.
   */
  export function source(
    input: IAutoMovieHumanToePart.IInput,
  ): IAutoMovieHumanToePart.ISourceResult {
    return humanToePartSource(input);
  }
}
