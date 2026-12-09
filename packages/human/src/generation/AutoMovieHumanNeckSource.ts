import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadInputs,
  IAutoMovieHumanNeckPrior,
  IAutoMovieHumanNeckSource,
} from "@automovie/interface";

import { humanNeckSourceOf } from "../internal/neck/neck-source/humanNeckSourceOf";
import { humanNeckSourcePoint } from "../internal/neck/neck-source/humanNeckSourcePoint";

/**
 * The retained neck's generating records, before any chain is constructed. The
 * head needs their mean, adopted posterior C7 point and endpoint jet; the
 * transitional trunk adapter now evaluates the composed mass instead of
 * constructing another skin from these original harmonic rows. Their private
 * shape and XZ perimeter normalization are not a published infrathyroid plane
 * or a closed three-dimensional base-tape construction. One rigid AP frame map
 * registers that local prior at the shared body-input C7 before its rows, mean,
 * posterior, head or joint consumers are published.
 *
 * @evidence contracts/common.md#principled-implementation Shares the existing four generating rows and their units, reads harmonic means analytically and takes the endpoint secant from the same final two authored points as the previous chain's linear endpoint derivative.
 * @evidence contracts/common.md#clear-and-simple-design One pure input record serves head layout and the remaining old trunk adapter, without constructing an unused neck mesh for the head.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Contains no generated-skin read, reference fit, ray intersection, new person constant or substitute tape claim.
 * @evidence contracts/common.md#meaningful-documentation Separates calibration units, original data, named C7 closure, projected normalization and unfinished anatomical tape contracts.
 * @evidence contracts/performance.md#efficient-algorithms Four fixed harmonic rows and two posterior evaluations supply the head frame; no periodic spline chain or section rings are needed by that consumer.
 * @evidence contracts/performance.md#reuse-equivalent-work The body passes this same resolved record to the head and transitional neck generator.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns four small descriptors and scalar frame data; only the immutable prior persists globally.
 */
export namespace AutoMovieHumanNeckSource {
  /**
   * Resolve world inputs into their one calibration-space source definition.
   *
   * @evidence contracts/common.md#principled-implementation Preserves log-interpolated intrinsic sizes and harmonic shapes, closes posterior phase pi at public C7 height and rigidly registers the local prior at the common body-frame C7 X. The intrinsic two-point secant is evaluated before translation and no curve is fitted.
   * @evidence contracts/common.md#clear-and-simple-design Produces descriptors and placement numbers only; a separate consumer may construct the old trunk's temporary chain.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts The old projected perimeter remains explicitly interim; no emitted chain, mesh, sampled ray or anatomical-site compensation determines the head frame.
   * @evidence contracts/common.md#meaningful-documentation States world-to-calibration conversion, local-to-common rigid registration, both C7 estimates and the distinction between generating placement and actual skin/tape geometry.
   * @evidence contracts/performance.md#efficient-algorithms A bounded four-row normalization and two analytic phase reads replace constructing a periodic chain merely to recover its inputs.
   * @evidence contracts/performance.md#reuse-equivalent-work One returned record supplies both consumers in the production definition.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Descriptor arrays are caller-owned and retain only immutable prior rows; no global body or source cache is added.
   */
  export function of(
    inputs: Pick<IAutoMovieHumanHeadInputs, "neck" | "neckBase" | "sex">,
    scale: number,
    prior?: IAutoMovieHumanNeckPrior.IPrior,
  ): IAutoMovieHumanNeckSource.IOutput {
    return humanNeckSourceOf(inputs, scale, prior);
  }

  /**
   * Evaluate the original harmonic authoring row, before any interpolation.
   *
   * @evidence contracts/common.md#principled-implementation Uses the prior's original cosine forward/height and sine lateral definitions with their declared scale and translation.
   * @evidence contracts/common.md#clear-and-simple-design A point evaluator is shared with the transitional chain adapter; no second shape formula is introduced.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Reads no emitted geometry or reference and applies no endpoint clamp.
   * @evidence contracts/common.md#meaningful-documentation Names authoring phase and calibration-mm output, distinct from an interpolated skin.
   * @evidence contracts/performance.md#efficient-algorithms Linear work in the fixed harmonic count.
   * @evidenceExclude contracts/performance.md#reuse-equivalent-work One synchronous point read coordinates no requests or cache.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one owned tuple without retaining source data.
   */
  export function point(
    row: IAutoMovieHumanNeckSource.IRow,
    phase: number,
  ): AutoMovieVector3Tuple {
    return humanNeckSourcePoint(row, phase);
  }
}
