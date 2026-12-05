import type {
  IAutoMovieHumanNeckConstruction,
  IAutoMovieHumanNeckSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNeckConstructionDefine } from "../internal/neck/neck-construction/humanNeckConstructionDefine";
import { humanNeckConstructionGenerate } from "../internal/neck/neck-construction/humanNeckConstructionGenerate";

/**
 * The old trunk's temporary neck chain from the actual composed head source.
 * Its internal overlap interval is not an anatomical tape. The public source
 * owner supplies value and parameter jets for each retained interior knot and
 * both boundaries. The same parameter and shared-jet interpolator retain each
 * cubic/quintic span in real arithmetic; binary64 agreement is tested. Open
 * ends and the old trunk's phase resolution differ. The actual axis is borrowed
 * unchanged. The alias head belongs to that trunk consumer, not a second
 * anatomical head or a production-tree view.
 *
 * @evidence contracts/common.md#principled-implementation Evaluates a regular interval of the same original mass source through the engine, retaining its parameter and value/first/second jets. Endpoint Hermite uniqueness preserves each degree-at-most-five span without a refit.
 * @evidence contracts/common.md#clear-and-simple-design One adapter returns its input view and complete engine result; the old trunk still owns its chain readers.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Constructs no Human-local loft, independent harmonic skin, sampled replacement outline or hidden diagnostic fallback.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes the original source interval, open adapter chain, old alias, changed output and unfinished anatomical tapes.
 * @evidence contracts/performance.md#efficient-algorithms Prepares four source outlines and one engine loft on the selected existing stations, without a full body or repeated head composition.
 * @evidence contracts/performance.md#reuse-equivalent-work Reads the already composed mass's original outlines/fullness and borrows its factory axis; no second head or source conversion is required.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The caller owns one interval view, its copied scalar records and loft result. Its axis shares the original definition lifetime; no global chain is retained.
 */
export namespace AutoMovieHumanNeckConstruction {
  /**
   * Evaluate the mass's neck interval for the remaining old trunk.
   *
   * @param mass The exact canonical shoulder-fullness mass composed for the
   *   production head.
   * @param placement Existing internal overlap mean, named C7 height and phase
   *   resolution; its harmonic rows do not supply this skin.
   * @returns Original interval and complete engine result. A changed interval
   *   is not claimed identical to the old nonplanar harmonic chain or to the
   *   whole mass's final coefficient interpolation between sections.
   * @evidence contracts/common.md#principled-implementation Retains the prepared parameter and expresses its derivatives in the restricted curve's normalized parameter. All interior shape knots survive and source-owner jets define both boundaries. Open closure is represented by an absent pole, independently of the source parameter.
   * @evidence contracts/common.md#clear-and-simple-design Restricts source records to the interval and delegates interpolation, every section and the chain to the engine.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not refit, omit an interior source knot, infer an anatomical base tape, suppress raw failures or recreate an independent harmonic skin.
   * @evidence contracts/common.md#meaningful-documentation States interval meaning, alias, resolution, source preservation and final-loft limits.
   * @evidence contracts/performance.md#efficient-algorithms Prepares each original scalar once, reads its retained knots/boundaries and builds one interval loft. Natural source jets use one combined O(log n) span lookup; quintic reads use two O(log n) span lookups. No full head or body is rebuilt.
   * @evidence contracts/performance.md#reuse-equivalent-work Uses the caller's already composed mass instead of rebuilding HeadLane or decoding its metre declaration again.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one caller-owned view/result pair with copied scalar records and a borrowed original axis, without global retention.
   */
  export function generate(
    mass: IAutoMovieViewPart,
    placement: IAutoMovieHumanNeckSource.IOutput,
  ): IAutoMovieHumanNeckConstruction.IOutput {
    return humanNeckConstructionGenerate(mass, placement);
  }

  /**
   * Restrict the actual lower material before any loft, retaining its
   * parameter, all interior knots and both available scalar jets.
   */
  export function define(
    mass: IAutoMovieViewPart,
    placement: IAutoMovieHumanNeckSource.IOutput,
  ): IAutoMovieViewPart {
    return humanNeckConstructionDefine(mass, placement);
  }
}
