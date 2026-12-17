import type { AutoMovieArchetypeWindow } from "../../architecture/building/AutoMovieArchetypeWindow";

/** The discrete choices a window is made by. */
export interface IWindowChoices {
  /** The sash structure. */
  kind: AutoMovieArchetypeWindow.Kind;
}
