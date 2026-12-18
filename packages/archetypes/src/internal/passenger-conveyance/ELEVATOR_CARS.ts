import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/**
 * The car heights inside the car, the MonoSpace 4 DX Pro's, metres, the least
 * first.
 */
export const ELEVATOR_CARS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeElevator.Height,
      Readonly<Partial<Record<AutoMovieArchetypeElevator.Dimension, number>>>
    >
  >
> = {
  "2100": { height: 2.1 },
  "2200": { height: 2.2 },
  "2300": { height: 2.3 },
  "2400": { height: 2.4 },
};
