import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/** The rims a specimen's tyres seat on where its author states none, estimated, metres. */
export const MOTORCYCLE_RIMS: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Kind, number>
> = {
  motorcycle: 17 * AutoMovieArchetypeUnits.INCH,
  scooter: 10 * AutoMovieArchetypeUnits.INCH,
};
