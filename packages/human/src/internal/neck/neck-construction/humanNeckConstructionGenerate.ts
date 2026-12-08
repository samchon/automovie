import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type {
  IAutoMovieHumanNeckConstruction,
  IAutoMovieHumanNeckSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanNeckConstructionDefine } from "./humanNeckConstructionDefine";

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
export function humanNeckConstructionGenerate(
  mass: IAutoMovieViewPart,
  placement: IAutoMovieHumanNeckSource.IOutput,
): IAutoMovieHumanNeckConstruction.IOutput {
  const part: IAutoMovieViewPart = humanNeckConstructionDefine(mass, placement);
  return { part, loft: AutoMovieEngineViewLoft.create(part) };
}
