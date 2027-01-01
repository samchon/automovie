import type { AutoMovieArchetypeDiveMask } from "../../../../templates/props/AutoMovieArchetypeDiveMask";
import { DIVE_MASK_REFERENCE } from "./DIVE_MASK_REFERENCE";

export const DIVE_MASK_PUBLIC_REFERENCE: Readonly<Record<AutoMovieArchetypeDiveMask.Dimension, number>> = {
  ...DIVE_MASK_REFERENCE,
  width: 0.155,
  height: 0.08,
  mass: 0.2,
};
