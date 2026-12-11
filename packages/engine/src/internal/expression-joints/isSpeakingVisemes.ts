import type {
  AutoMovieViseme,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

/**
 * Whether viseme weights speak: any viseme but `sil` weighs above zero.
 * Outside every line the weights are `{ sil: 1 }`, which speaks nothing.
 *
 * @param visemes The viseme weights.
 * @returns Whether a viseme but `sil` weighs.
 */
export function isSpeakingVisemes(visemes: IAutoMovieHumanVisemeWeights): boolean {
  for (const [viseme, weight] of Object.entries(visemes) as [
    AutoMovieViseme,
    number | undefined,
  ][])
    if (viseme !== "sil" && (weight ?? 0) > 0) return true;
  return false;
}
