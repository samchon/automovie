import type { AutoMovieArchetypeFireExtinguisher } from "../../models/props/equipment/AutoMovieArchetypeFireExtinguisher";

/**
 * Authored size of a 5 lb dry-chemical extinguisher.
 *
 * Lengths and the pin's pull are metres, the mass is kilograms and the lever's
 * travel is degrees.
 */
export const FIRE_EXTINGUISHER_SIZE: Readonly<AutoMovieArchetypeFireExtinguisher.ISize> = {
  height: 0.416,
  diameter: 0.108,
  width: 0.184,
  mass: 4.3,
  lever: 20,
  pin: 0.04,
};
