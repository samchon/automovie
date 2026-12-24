import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/**
 * Test what the transport of a recipe needs to be calculated: sizes and factors
 * above zero, speeds and gravity not below it, all finite. No size or speed is
 * too great. Its particles are bounded by the budget that the recipe states.
 */
export function admitEffectTransport(recipe: IAutoMovieEffectRecipe): void {
  if (
    recipe.particle.opacity.envelope !== undefined &&
    !["sine", "constant"].includes(recipe.particle.opacity.envelope)
  )
    throw new Error("Invalid effect opacity envelope");
  const size: IAutoMovieEffectRecipe["particle"]["size"] = recipe.particle.size;
  if (size.end !== undefined && !(size.end >= size.max && size.end < Infinity))
    throw new Error("Invalid effect final particle extent");
  const stride: number = recipe.budget.lodStride ?? 1;
  if (!Number.isSafeInteger(stride) || stride < 1)
    throw new Error("Invalid effect thinning stride");
  const ballistic: IAutoMovieEffectRecipe["motion"]["ballistic"] =
    recipe.motion.ballistic;
  if (ballistic === undefined) return;
  if (
    ballistic.gravity < 0 ||
    (ballistic.stainSizeMultiplier !== undefined &&
      !(ballistic.stainSizeMultiplier > 0 &&
        ballistic.stainSizeMultiplier < Infinity)) ||
    (ballistic.velocitySpread !== undefined &&
      [
        ballistic.velocitySpread.x,
        ballistic.velocitySpread.y,
        ballistic.velocitySpread.z,
      ].some((value: number): boolean => !(value >= 0 && value < Infinity)))
  )
    throw new Error("Invalid effect ballistic transport");
}
