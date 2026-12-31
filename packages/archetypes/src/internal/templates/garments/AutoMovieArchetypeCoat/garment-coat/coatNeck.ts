import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";

type Formula = IAutoMovieGarmentDeclaration.Formula;

/** Which collar a coat has, told by the collar's own measures and not by the coat's name. */
export function coatNeck(params: AutoMovieArchetypeCoat.IParams<Formula>): Neck {
  if (isNotched(params)) return { type: "notched", params };
  return isShawl(params)
    ? { type: "shawl", params }
    : { type: "stand", params };
}

type Neck =
  | { readonly type: "notched"; readonly params: AutoMovieArchetypeCoat.ITailored<Formula> }
  | { readonly type: "shawl"; readonly params: AutoMovieArchetypeCoat.ICardigan<Formula> }
  | { readonly type: "stand"; readonly params: AutoMovieArchetypeCoat.ICasualJacket<Formula> };

/** The collar states a notch, where it meets the lapels. */
const isNotched = (
  params: AutoMovieArchetypeCoat.IParams<Formula>,
): params is AutoMovieArchetypeCoat.ITailored<Formula> => "notch" in params.collar;

/** The collar runs on into the lapels, so one width measures it. */
const isShawl = (
  params: AutoMovieArchetypeCoat.ICardigan<Formula> | AutoMovieArchetypeCoat.ICasualJacket<Formula>,
): params is AutoMovieArchetypeCoat.ICardigan<Formula> => "width" in params.collar;
