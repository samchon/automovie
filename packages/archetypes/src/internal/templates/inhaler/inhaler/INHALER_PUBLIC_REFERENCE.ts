import type { AutoMovieArchetypeInhaler } from "../../../../templates/props/AutoMovieArchetypeInhaler";
import { INHALER_REFERENCE } from "./INHALER_REFERENCE";

export const INHALER_PUBLIC_REFERENCE: Readonly<Record<AutoMovieArchetypeInhaler.Dimension, number>> = {
  ...INHALER_REFERENCE,
  mass: 0.03,
};
