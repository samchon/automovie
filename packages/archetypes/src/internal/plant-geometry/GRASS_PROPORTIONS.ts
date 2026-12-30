import type { AutoMovieArchetypeGrass } from "../../models/nature/AutoMovieArchetypeGrass";
import { quotient } from "../authored-measures/quotient";

/** Estimated proportions of the clump's parts that no drawn dimension states. */
export const GRASS_PROPORTIONS: Readonly<AutoMovieArchetypeGrass.IForm> = {
  blades: 14,
  bladeLean: quotient<never>(180, 7),
  bladeThickness: 0.0005,
  culms: 5,
  culmBearing: 36,
  culmRadius: 0.0012,
  crown: 0.25,
  raceme: 0.15,
  racemeRadius: 0.0018,
};
