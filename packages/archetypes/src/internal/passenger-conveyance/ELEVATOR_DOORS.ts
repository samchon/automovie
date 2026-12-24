import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/**
 * The door's clear heights, metres, the least first.
 *
 * @reference KONE, MonoSpace 4 DX Core and Pro planning guide, p. 9,
 *   https://www.kone.co.uk/Images/KONE-MonoSpace-4-DX-Core-and-Pro-Planning-Guide-GBIR_tcm45-139450.pdf:
 *   door heights 2 000, 2 100, 2 200 and 2 300 mm.
 */
export const ELEVATOR_DOORS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeElevator.Height,
      Readonly<Partial<Record<AutoMovieArchetypeElevator.Dimension, number>>>
    >
  >
> = {
  "2000": { doorHeight: 2.0 },
  "2100": { doorHeight: 2.1 },
  "2200": { doorHeight: 2.2 },
  "2300": { doorHeight: 2.3 },
};
