import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/** The colours of a lift, which are chosen and which an author can state over. */
export const ELEVATOR_COLORS: Readonly<
  Record<AutoMovieArchetypeElevator.Colored, string>
> = {
  walls: "#9aa1a8",
  floor: "#5d6166",
  doors: "#c3c8cd",
  landing: "#d9d5cc",
  plates: "#b9bec4",
  buttons: "#e6e8ea",
};
