import type { AutoMovieHumanHairColor } from "@automovie/interface";

import type { IHumanParameterChoice } from "./IHumanParameterChoice";

/** Hair, brows and lashes share the same colour vocabulary. */
export const HUMAN_PARAMETER_HAIR_COLOR: IHumanParameterChoice<
  AutoMovieHumanHairColor,
  false
> = {
  type: "choice",
  values: {
    black: true,
    darkBrown: true,
    brown: true,
    lightBrown: true,
    blond: true,
    auburn: true,
    red: true,
    gray: true,
    white: true,
  },
};
