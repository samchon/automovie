import type { AutoMovieArchetypeBlanket } from "../../models/props/household/AutoMovieArchetypeBlanket";

/** One authored layout for each blanket kind, without a measured product. */
export const BLANKET_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeBlanket.Kind,
    Readonly<Record<AutoMovieArchetypeBlanket.Dimension, number>>
  >
> = {
  throw: { width: 1.3, length: 1.7, thickness: 0.02, arealMass: 0.4 },
  duvet: { width: 2, length: 2.2, thickness: 0.08, arealMass: 0.55 },
  quilt: { width: 2, length: 2.2, thickness: 0.025, arealMass: 0.6 },
};
