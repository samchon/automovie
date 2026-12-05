import type { IAutoMovieHumanLegSourceFamily } from "@automovie/interface";

import { humanLegSourceFamilyCreate } from "../internal/leg/leg-source-family/humanLegSourceFamilyCreate";

/**
 * One leg family authors its local calf/ankle law before the full proximal
 * source is requested.
 *
 * @evidence contracts/common.md#principled-implementation LegWalk's pure bone/site chart supplies a common calf-to-cap C2 scalar law, intentionally replacing whole-leg natural coupling there. Full leg and foot consume its same angle parameter, axis and qualified jets; actual parent completion remains explicit.
 * @evidence contracts/common.md#clear-and-simple-design Base, latest coupled definition and ankle capability have one invocation owner instead of a preview leg or cross-request cache.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts A complete-parent request cannot return the uncoupled base while completion is pending or failed; source errors are not cached as successful alternatives.
 * @evidence contracts/common.md#meaningful-documentation Distal reading does not assert successful proximal contact or a completed trunk; current/bind preserve the existing production assembly order.
 * @evidence contracts/performance.md#efficient-algorithms Cold ankle demand closes only calf-and-later site constraints and no thigh or upper-body constraint. Full demand prepares the remaining original controls and actual coupled work. Intermediate rows are shape laws rather than additional measurements.
 * @evidence contracts/performance.md#reuse-equivalent-work Proximal-only trial changes preserve the same immutable distal authority and therefore do not invalidate the foot's unchanged generating input.
 * @evidence contracts/performance.md#bound-retention-and-release-resources One body context owns a base, latest coupled definition and one ankle owner; replaced contexts share no result.
 */
export namespace AutoMovieHumanLegSourceFamily {
  /**
   * Own the lazy base and explicit completion without a global registry.
   *
   * @evidence contracts/common.md#principled-implementation Builds the original bone/site chart directly, authors one common bounded calf/ankle law and passes it to full leg and regional foot consumers. The full resolver requires a genuinely published coupled result.
   * @evidence contracts/common.md#clear-and-simple-design Three small demand methods close one production family's lifetime.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not substitute the base after failed completion or translate a failed parent into valid foot geometry.
   * @evidence contracts/common.md#meaningful-documentation The ankle capability qualifies only its retained interval; full-parent errors remain observable when that separate stage is requested.
   * @evidence contracts/performance.md#efficient-algorithms Local demand omits proximal tape solves; whole demand shares those already solved local tuples and the same prepared frame. No loft is prepared here.
   * @evidence contracts/performance.md#reuse-equivalent-work The final reparent and ankle owner share the base's same distal authority; a new family is required for a changed source epoch.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Keeps only the base, latest trial and one ankle owner for this context; no earlier trial list or process survives it.
   */
  export function create(
    input: IAutoMovieHumanLegSourceFamily.IInput,
  ): IAutoMovieHumanLegSourceFamily.IOutput {
    return humanLegSourceFamilyCreate(input);
  }
}
