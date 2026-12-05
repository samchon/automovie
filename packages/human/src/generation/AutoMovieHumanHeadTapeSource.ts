import type {
  IAutoMovieHumanHeadTapeSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadTapeSourceAt } from "../internal/head/head-tape-source/humanHeadTapeSourceAt";
import { humanHeadTapeSourceMeasure } from "../internal/head/head-tape-source/humanHeadTapeSourceMeasure";
import { humanHeadTapeSourceOf } from "../internal/head/head-tape-source/humanHeadTapeSourceOf";
import { humanHeadTapeSourcePlane } from "../internal/head/head-tape-source/humanHeadTapeSourcePlane";

/**
 * Actual oblique head-tape paths on the original native generating field.
 *
 * The authored upright frame uses +X anterior, +Y superior and +Z left. A
 * permitted plane is Y=a+bX, b>=0: front higher, without side tilt. This owner
 * measures a specified regular plane; anatomical path search and public-input
 * closure belong to HeadTape, not to a horizontal proxy.
 *
 * @evidence contracts/common.md#principled-implementation Reads original supports/fullness and actual frame jets, implicitly differentiates the specified plane/source intersection and integrates its world derivative through the engine's shared curve-length owner.
 * @evidence contracts/common.md#clear-and-simple-design Original admission, a plane record and its source-path reader are separate from anatomical maximum search.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no mesh, polyline tape, fitted tilt, private loft or unavailable derivative replacement; singular or overflowing path premises fail explicitly.
 * @evidence contracts/common.md#meaningful-documentation States anatomical frame, physical units, permitted plane family, transversality and numerical quadrature limits.
 * @evidence contracts/performance.md#efficient-algorithms Each source admits once; bounded bracketed point solves precede one actual source2 read per quadrature query. Horizontal paths need only phase values.
 * @evidence contracts/performance.md#reuse-equivalent-work All planes borrow the same admitted original source; point-only inversion shares the two exact endpoint station readers and carries its selected trial into the final phase read.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Readers retain one actual part and its original scalar preparations; a measure retains at most two endpoints plus its active bracket and no arbitrary trial-station map or global cache.
 */
export namespace AutoMovieHumanHeadTapeSource {
  /**
   * Admit the actual complete original field once, without lofting.
   *
   * @evidence contracts/common.md#principled-implementation Uses the same public original-source admission as the native geometry reader.
   * @evidence contracts/common.md#clear-and-simple-design One reader retains its exact part and scalar preparations.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Girth-only or failed direct sources are refused instead of replaced.
   * @evidence contracts/common.md#meaningful-documentation Admission does not imply that every proposed oblique path is regular.
   * @evidence contracts/performance.md#efficient-algorithms Original scalar admission is linear in declared knot populations.
   * @evidence contracts/performance.md#reuse-equivalent-work Subsequent path queries reuse the admitted scalar preparations.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns caller-owned source references without global retention.
   */
  export function of(
    part: IAutoMovieViewPart,
  ): IAutoMovieHumanHeadTapeSource.IReader {
    return humanHeadTapeSourceOf(part);
  }

  /**
   * Construct a plane from actual anterior/posterior original points.
   *
   * @evidence contracts/common.md#principled-implementation Actual phase0 and pi source points define the sagittal plane; equal heights produce the horizontal member explicitly.
   * @evidence contracts/common.md#clear-and-simple-design One plane record supplies all subsequent phase queries.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Refuses invalid source stations, reversed heights or nonpositive sagittal span instead of moving anchors.
   * @evidence contracts/common.md#meaningful-documentation The authored head frame, physical heights and front-higher premise are explicit.
   * @evidence contracts/performance.md#efficient-algorithms Two native value queries and constant scalar arithmetic.
   * @evidence contracts/performance.md#reuse-equivalent-work Both queries borrow the same admitted original reader.
   * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources Returns fixed-size numeric data only.
   */
  export function plane(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    front: number,
    back: number,
  ): IAutoMovieHumanHeadTapeSource.IPlane {
    return humanHeadTapeSourcePlane(reader, front, back);
  }

  /**
   * Read the actual regular path and its analytic implicit tangent.
   *
   * @evidence contracts/common.md#principled-implementation The exact plane residual selects an original source station; total differentiation gives ds/dphi=-(Pphi.y-b*Pphi.x)/(Ps.y-b*Ps.x), then P'=Pphi+Ps*ds/dphi.
   * @evidence contracts/common.md#clear-and-simple-design Value-only station solving precedes one physical source2/frame read; a horizontal member needs phase geometry only.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No finite differences, missing derivative, sampled replacement field or out-of-domain cap extension supplies the tangent.
   * @evidence contracts/common.md#meaningful-documentation Requires a positive station-plane derivative and reports unresolved source roots explicitly; this is not a global intersection certificate.
   * @evidence contracts/performance.md#efficient-algorithms At most48 safeguarded secant/bisection queries and one native physical2 read; a horizontal path has constant work.
   * @evidence contracts/performance.md#reuse-equivalent-work The final value read supplies the original frame and point used with the same source's analytic tangent.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Numerical scratch and all returned vectors belong to the call; no path cache survives.
   */
  export function at(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    plane: IAutoMovieHumanHeadTapeSource.IPlane,
    phase: number,
  ): IAutoMovieHumanHeadTapeSource.IReading {
    return humanHeadTapeSourceAt(reader, plane, phase);
  }

  /**
   * Integrate the actual source spans with the shared engine rule.
   *
   * @evidence contracts/common.md#principled-implementation Integrates the actual world-mm tangent norm in its radian chart using the engine's existing K/2K Gauss-Legendre owner.
   * @evidence contracts/common.md#clear-and-simple-design Original knot-plane crossings split the four phase quarters before quadrature; length and K/2K difference remain separate observations.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Neither the difference nor a specified-path length is a global maximum or interval error certificate.
   * @evidence contracts/common.md#meaningful-documentation Returns mm and preserves all original source/root/derivative failures.
   * @evidence contracts/performance.md#efficient-algorithms N original knot planes use bounded native phase inversions, then the resulting O(N) pieces use the shared K/2K quadrature policy and at's source-query bound.
   * @evidence contracts/performance.md#reuse-equivalent-work Every derivative query borrows the same actual source and plane; the two exact endpoint Point0 preparations are shared across phases and each selected trial supplies its final phase geometry.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The synchronous measure retains two successful endpoint readers and its active bracket; selected-trial numeric data expires after its final phase read.
   */
  export function measure(
    reader: IAutoMovieHumanHeadTapeSource.IReader,
    plane: IAutoMovieHumanHeadTapeSource.IPlane,
    subdivisions: number | undefined = undefined,
  ): IAutoMovieHumanHeadTapeSource.MeasureResult {
    return humanHeadTapeSourceMeasure(reader, plane, subdivisions);
  }
}
