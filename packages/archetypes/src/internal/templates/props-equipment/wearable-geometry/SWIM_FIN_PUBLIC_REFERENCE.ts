import type { AutoMovieArchetypeSwimFin } from "../../../../templates/props/AutoMovieArchetypeSwimFin";
import { SWIM_FIN_REFERENCE } from "./SWIM_FIN_REFERENCE";

export const SWIM_FIN_PUBLIC_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSwimFin.BladeDimension | keyof AutoMovieArchetypeSwimFin.IReference, number>
> = {
  ...SWIM_FIN_REFERENCE,
  length: 0.375,
  width: 0.2,
  mass: 0.8,
};
