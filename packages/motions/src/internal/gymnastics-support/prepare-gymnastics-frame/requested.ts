import type { AutoMovieHumanoidBone, IAutoMovieResolveCenterOfMass } from "@automovie/interface";

/**
 * The bones a mass model reads, each once after the bones already asked for,
 * in the model's order.
 * Parameter asked: The bones already asked for, kept as they are.
 * Parameter model: The mass model.
 * Returns: The asked bones, then each segment's bone not asked before.
 */
export function requested(
  asked: readonly AutoMovieHumanoidBone[],
  model: IAutoMovieResolveCenterOfMass.IModel,
): AutoMovieHumanoidBone[] {
  const bones: AutoMovieHumanoidBone[] = [...asked];
  for (const segment of model.segments)
    if (!bones.includes(segment.bone)) bones.push(segment.bone);
  return bones;
}
