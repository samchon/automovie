import type { AutoMovieArchetypeCoat } from "../../../../../templates/garments/AutoMovieArchetypeCoat";

/** Which collar a coat has, told by the collar's own measures and not by the coat's name. */
export function coatNeck(params: AutoMovieArchetypeCoat.IParams): Neck {
  if (isNotched(params)) return { type: "notched", params };
  return isShawl(params)
    ? { type: "shawl", params }
    : { type: "stand", params };
}

type Neck =
  | { readonly type: "notched"; readonly params: AutoMovieArchetypeCoat.ITailored }
  | { readonly type: "shawl"; readonly params: AutoMovieArchetypeCoat.ICardigan }
  | { readonly type: "stand"; readonly params: AutoMovieArchetypeCoat.ICasualJacket };

/** The collar states a notch, where it meets the lapels. */
const isNotched = (params: AutoMovieArchetypeCoat.IParams): params is AutoMovieArchetypeCoat.ITailored =>
  "notch" in params.collar;

/** The collar runs on into the lapels, so one width measures it. */
const isShawl = (
  params: AutoMovieArchetypeCoat.ICardigan | AutoMovieArchetypeCoat.ICasualJacket,
): params is AutoMovieArchetypeCoat.ICardigan => "width" in params.collar;
