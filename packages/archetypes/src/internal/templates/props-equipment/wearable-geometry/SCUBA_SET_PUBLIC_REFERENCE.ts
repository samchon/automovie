import type { AutoMovieArchetypeScubaSet } from "../../../../templates/props/AutoMovieArchetypeScubaSet";
import { SCUBA_SET_REFERENCE } from "./SCUBA_SET_REFERENCE";

export const SCUBA_SET_PUBLIC_REFERENCE: Readonly<Record<AutoMovieArchetypeScubaSet.Dimension, number>> = {
  ...SCUBA_SET_REFERENCE,
  length: 0.65,
  diameter: 0.18,
  mass: 17.5,
};
