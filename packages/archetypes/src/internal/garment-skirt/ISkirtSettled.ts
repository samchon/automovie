import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/** A local equilibrium ready for independent contact validation. */
export interface ISkirtSettled {
  readonly type: "settled";
  readonly fit: Omit<Skirt.IFit, "stretch">;
}
