import type {
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanToePart,
} from "@automovie/interface";

import { humanToePartCreate } from "../internal/digit/toe-part/humanToePartCreate";
import { humanToePartDefine } from "../internal/digit/toe-part/humanToePartDefine";
import { humanToePartSource } from "../internal/digit/toe-part/humanToePartSource";

/**
 * Toe skin from foot-axis observations, with parallel source section planes.
 * The retained across means and breadth gaps were measured in that foot
 * frame, not in planes normal to a toe bone. Its plan-affine centre may drift across the
 * foot while the fixed plane owns those original measurements. Station is
 * foot-along distance, so every point of a section has that same foot-along
 * coordinate, including a cap whose centre path is oblique.
 *
 * @evidence contracts/common.md#principled-implementation Uses the existing parallel-axis declaration to retain the foot-axis skin observation frame while original origin curves pass through the generating centres and apex.
 * @evidence contracts/common.md#clear-and-simple-design One toe-specific source builder separates foot-axis skin data from a finger's bone-normal walk.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not rotate measured breadth into a new normal plane, clamp a point, offset a cap or wait for an unrelated world-extremum solver.
 * @evidence contracts/common.md#meaningful-documentation States the measuring frame, authored station, generating-centre meaning and independence from a skeletal toe model or final join.
 * @evidence contracts/performance.md#efficient-algorithms Converts n generating points into three coordinate curves and O(n) named sites; the existing shared operator owns loft cost.
 * @evidence contracts/performance.md#reuse-equivalent-work One parallel-axis AST supplies production conversion, original inspection and the tree without a second frame implementation.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned source results without caches, samplers or realized skin references.
 */
export namespace AutoMovieHumanToePart {
  /**
   * Build the actual toe source and production AST in its observation frame.
   *
   * @evidence contracts/common.md#principled-implementation Projects each generating point onto the supplied foot direction for station, keeps up/across fixed, and gives the original coordinate curves and signed edge laws to SiteViewPart.
   * @evidence contracts/common.md#clear-and-simple-design Existing parallel-axis and site owners perform interpolation and lofting; this builder only owns the anatomical chart and named source data.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Rejects non-increasing stations instead of clipping a root or tip; no tangent-normal reinterpretation, fitted compensation or final geometry readback is used.
   * @evidence contracts/common.md#meaningful-documentation Distinguishes foot-along station from centreline arclength and a generated apex from a bony endpoint that needs another cap reach.
   * @evidence contracts/performance.md#efficient-algorithms Uses O(n) point projection and site conversion before one shared source/loft build.
   * @evidence contracts/performance.md#reuse-equivalent-work The identical authored axis record is passed to source evaluation and retained on the returned production view.
   * @evidence contracts/performance.md#bound-retention-and-release-resources All arrays belong to the returned source result; no cross-person state or host surface is retained.
   */
  export function create(
    input: IAutoMovieHumanToePart.IInput,
  ): IAutoMovieHumanSourceRealization {
    return humanToePartCreate(input);
  }

  /**
   * Prepare the actual original once, leaving realization to the caller.
   *
   * @evidence contracts/common.md#principled-implementation The same canonical parallel axis reads the authored height source, while final upper/lower curves retain that source's exact clock, knots and jets.
   * @evidence contracts/common.md#clear-and-simple-design Replaces only the two vertical original curves and unions their emission knots; horizontal guides and fullness retain their original ownership.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not re-solve independent vertical sites or replace moving height with an endpoint affine approximation.
   * @evidence contracts/common.md#meaningful-documentation Distinguishes optional constant-height fixtures from production's explicit local-parent vertical transfer.
   * @evidence contracts/performance.md#efficient-algorithms One O(n) shared preparation precedes a finite station union and view conversion, without lofting.
   * @evidence contracts/performance.md#reuse-equivalent-work Returns the same final part/view for metric reads and one later loft.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The synchronous caller owns the finite preparation and borrows only its own toe's original vertical source.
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
   *
   * @evidence contracts/common.md#principled-implementation The original vertical source owns its station clock; two endpoint knots in X/Z share that exact mm clock and production Y retains its complete original. World projection checks the supplied points without redefining a closed parameter endpoint.
   * @evidence contracts/common.md#clear-and-simple-design Returns the exact SiteViewPart input that create consumes, so original metric queries need no temporary loft or alternate geometry.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Rejects a plan-affine or explicit-height mismatch outside the stated binary64 construction allowance instead of fitting a curve or moving a point.
   * @evidence contracts/common.md#meaningful-documentation States affine ownership, physical station, the roundoff allowance and the unavailable-source failure boundary.
   * @evidence contracts/performance.md#efficient-algorithms Projects and checks n points once; X/Z each have two knots and the existing Y source is shared, with no loft performed.
   * @evidence contracts/performance.md#reuse-equivalent-work The returned declaration is the actual production input and serves independent input-dimension source queries.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned input arrays or one failure without retaining geometry or a sampler.
   */
  export function source(
    input: IAutoMovieHumanToePart.IInput,
  ): IAutoMovieHumanToePart.ISourceResult {
    return humanToePartSource(input);
  }
}
