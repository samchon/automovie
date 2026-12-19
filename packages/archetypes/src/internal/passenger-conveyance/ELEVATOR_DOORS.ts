import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/** The door's clear heights, metres, the least first. */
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
