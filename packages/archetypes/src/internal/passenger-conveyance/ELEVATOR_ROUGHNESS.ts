import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/**
 * The finish of what has a colour of its own: a car of brushed sheet steel on a rubber
 * floor, brushed doors and faceplates, polished buttons and a painted plaster wall at the
 * landing. Estimates by eye, not measured data.
 */
export const ELEVATOR_ROUGHNESS: Readonly<
  Record<AutoMovieArchetypeElevator.Colored, number>
> = {
  walls: 0.4,
  floor: 0.8,
  doors: 0.3,
  landing: 0.9,
  plates: 0.3,
  buttons: 0.2,
};
