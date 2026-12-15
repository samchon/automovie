import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeScenicShip } from "../../vehicles/water/AutoMovieArchetypeScenicShip";

/**
 * SI units for the recorded staging dimensions.
 */
export const SCENIC_SHIP_UNITS: Readonly<
  Record<AutoMovieArchetypeScenicShip.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  beam: "m",
  draft: "m",
  freeboard: "m",
  mass: "kg",
};
