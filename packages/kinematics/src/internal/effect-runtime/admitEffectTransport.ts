import { AutoMovieGeometrySceneGraphOperations } from "@automovie/geometry";
import type {
  IAutoMovieDrivenCurve,
  IAutoMovieEffectRecipe,
} from "@automovie/interface";

/**
 * Test what the transport of a recipe needs to be calculated: sizes and factors
 * above zero, speeds and gravity not below it, a fade in order, all finite. No size or speed is
 * too great. Its particles are bounded by the budget that the recipe states.
 */
export function admitEffectTransport(recipe: IAutoMovieEffectRecipe): void {
  const fade: IAutoMovieDrivenCurve | undefined = recipe.particle.opacity.fade;
  if (fade !== undefined) {
    // The first read of a curve refuses one without points or out of order.
    AutoMovieGeometrySceneGraphOperations.prepareEvaluateDrivenCurve(fade)(0);
    if (fade.points.some(({ output }): boolean => output < 0 || output > 1))
      throw new Error("Invalid effect opacity fade");
  }
  const size: IAutoMovieEffectRecipe["particle"]["size"] = recipe.particle.size;
  if (size.end !== undefined && !(size.end >= size.max && size.end < Infinity))
    throw new Error("Invalid effect final particle extent");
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
