import type { AutoMovieArchetypeLaptop } from "../../../../templates/props/AutoMovieArchetypeLaptop";

export const LAPTOP_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeLaptop.ICommonParams, "margin" | "opening" | "lidThickness" | "lidMass">
> = {
  margin: 0.008,
  opening: 110,
  lidThickness: 0.006,
  lidMass: 0.39,
};
