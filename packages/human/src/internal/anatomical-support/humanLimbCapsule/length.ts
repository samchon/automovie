import type { IAutoMovieHumanBindingLimb } from "@automovie/interface";
import { AutoMovieHumanSkeletonMath } from "../../../skeleton/AutoMovieHumanSkeletonMath";

export function length(limb: IAutoMovieHumanBindingLimb): number {
  return Math.hypot(...AutoMovieHumanSkeletonMath.sub(limb.to, limb.from));
}
