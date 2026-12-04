import type { IAutoMovieHumanBindingLimb } from "@automovie/interface";

export function family(
  limb: IAutoMovieHumanBindingLimb,
): IAutoMovieHumanBindingLimb[] {
  return [limb, ...limb.kids.flatMap(family)];
}
