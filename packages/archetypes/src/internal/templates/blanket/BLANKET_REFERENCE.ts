import type { AutoMovieArchetypeBlanket } from "../../../templates/props/AutoMovieArchetypeBlanket";

export const BLANKET_REFERENCE: Readonly<Record<AutoMovieArchetypeBlanket.Kind, Readonly<Record<AutoMovieArchetypeBlanket.Size, number>>>> = {
  throw: { width: 1.3, length: 1.7, thickness: 0.02, arealMass: 0.4 },
  duvet: { width: 2, length: 2.2, thickness: 0.08, arealMass: 0.55 },
  quilt: { width: 2, length: 2.2, thickness: 0.025, arealMass: 0.6 },
};
