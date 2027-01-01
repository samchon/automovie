import type { AutoMovieArchetypeCigarette } from "../../../../templates/props/AutoMovieArchetypeCigarette";

export const CIGARETTE_REFERENCE: Readonly<
  Required<Pick<AutoMovieArchetypeCigarette.IParams, "length" | "diameter" | "filter" | "mass">>
> = {
  length: 0.084,
  diameter: 0.0079,
  filter: 0.025,
  mass: 0.0009,
};
