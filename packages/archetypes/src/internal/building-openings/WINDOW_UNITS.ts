import type { AutoMovieArchetypeWindow } from "../../architecture/building/AutoMovieArchetypeWindow";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Units used for window sizes, sash motion and assembled mass. */
export const WINDOW_UNITS: Readonly<
  Record<AutoMovieArchetypeWindow.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  sillHeight: "m",
  handleHeight: "m",
  swing: "degrees",
  travel: "m",
  mass: "kg",
};
