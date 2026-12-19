import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";

/** The discrete choices a bar is made by. */
export interface IBarChoices {
  /** A high bar, a grab bar or a rail. */
  kind: AutoMovieArchetypeBar.Kind;

  /** The wall a grab bar is on. */
  wall?: AutoMovieArchetypeBar.Wall;
}
