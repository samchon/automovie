import type { AutoMovieArchetypeFireExtinguisher } from "../../../../../templates/props/AutoMovieArchetypeFireExtinguisher";

/**
 * One maker's dry-chemical extinguishers by the pounds of agent they hold.
 *
 * Lengths are metres and masses kilograms. The mass is the maker's approximate
 * shipping weight, the only one its table gives.
 *
 * @reference [Buckeye ABC Dry Chemical specification](https://argo.webstaurantstore.com/documents/specsheets/abc_dry_chemical.pdf):
 *   unit height, unit width, unit diameter and ship weight.
 */
export const FIRE_EXTINGUISHER_MODELS = {
  lb2_5: { height: 0.375, width: 0.124, diameter: 0.086, mass: 2.5 },
  lb5: { height: 0.416, width: 0.184, diameter: 0.108, mass: 4.5 },
  lb10: { height: 0.533, width: 0.197, diameter: 0.13, mass: 8.3 },
  lb10Short: { height: 0.425, width: 0.21, diameter: 0.152, mass: 8.6 },
  lb20: { height: 0.538, width: 0.222, diameter: 0.191, mass: 15.2 },
  lb30: { height: 0.694, width: 0.222, diameter: 0.191, mass: 23.7 },
} satisfies Readonly<Record<string, Readonly<Record<AutoMovieArchetypeFireExtinguisher.UnitDimension, number>>>>;
