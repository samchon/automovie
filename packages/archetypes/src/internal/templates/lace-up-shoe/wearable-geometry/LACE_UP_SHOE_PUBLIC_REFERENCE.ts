import type { AutoMovieArchetypeLaceUpShoe } from "../../../../templates/props/AutoMovieArchetypeLaceUpShoe";
import { LACE_UP_SHOE_REFERENCE } from "./LACE_UP_SHOE_REFERENCE";

export const LACE_UP_SHOE_PUBLIC_REFERENCE: Readonly<
  Record<AutoMovieArchetypeLaceUpShoe.FootprintDimension | keyof AutoMovieArchetypeLaceUpShoe.IReference, number>
> = {
  ...LACE_UP_SHOE_REFERENCE,
  length: 0.27,
  width: 0.115,
  mass: 0.24,
};
