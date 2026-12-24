import type { AutoMovieArchetypeCoat as Coat } from "../../models/garment/AutoMovieArchetypeCoat";

/** Which collar a coat has, told by the collar's own measures and not by the coat's name. */
export function coatNeck(params: Coat.IParams): Neck {
  if (isNotched(params)) return { type: "notched", params };
  return isShawl(params)
    ? { type: "shawl", params }
    : { type: "stand", params };
}

type Neck =
  | { readonly type: "notched"; readonly params: Coat.ITailored }
  | { readonly type: "shawl"; readonly params: Coat.ICardigan }
  | { readonly type: "stand"; readonly params: Coat.ICasualJacket };

/** The collar states a notch, where it meets the lapels. */
const isNotched = (params: Coat.IParams): params is Coat.ITailored =>
  "notch" in params.collar;

/** The collar runs on into the lapels, so one width measures it. */
const isShawl = (
  params: Coat.ICardigan | Coat.ICasualJacket,
): params is Coat.ICardigan => "width" in params.collar;
