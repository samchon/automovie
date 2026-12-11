import type {
  AutoMovieSkinJoint,
  IAutoMovieExpressionJoint,
  IAutoMovieHumanVisemeWeights,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import { VISEMES } from "../dialogue-visemes/VISEMES";
import { isSpeakingVisemes } from "./isSpeakingVisemes";

/**
 * The morph target weights a model's visemes set over its expression's, for a
 * model that carries `viseme_<name>` targets.
 *
 * Each viseme but `sil` weighs its target `viseme_<name>` by its weight,
 * clamped to `[0, 1]`, and 0 while the model does not speak, so a target
 * never outlasts its line. While the model speaks, each channel whose
 * expression joint moves a joint a viseme binds weighs 0: the visemes own
 * that joint, so its channel's target, what the channel's joint motion
 * leaves, yields to the visemes' too. Every other channel keeps the
 * expression's weight.
 *
 * @param visemes The viseme weights, or `undefined` outside speech.
 * @param bindings The model's `expressionJoints`.
 * @param visemeBindings The model's `visemeJoints`.
 * @returns The weights to set over the expression's channel weights.
 */
export function visemeExpressionWeights(
  visemes: IAutoMovieHumanVisemeWeights | undefined,
  bindings: readonly IAutoMovieExpressionJoint[],
  visemeBindings: readonly IAutoMovieVisemeJoint[],
): Map<string, number> {
  const speaking: boolean = visemes !== undefined && isSpeakingVisemes(visemes);
  const out: Map<string, number> = new Map();
  for (const viseme of VISEMES)
    if (viseme !== "sil")
      out.set(
        `viseme_${viseme}`,
        speaking ? Math.max(0, Math.min(1, visemes![viseme] ?? 0)) : 0,
      );
  if (!speaking) return out;
  const owned: Set<AutoMovieSkinJoint> = new Set(
    visemeBindings.map((b: IAutoMovieVisemeJoint): AutoMovieSkinJoint => b.joint),
  );
  for (const binding of bindings)
    if (owned.has(binding.joint)) out.set(binding.channel, 0);
  return out;
}
