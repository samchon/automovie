import type { AutoMovieArchetypeTrafficCone } from "../../../templates/architecture/AutoMovieArchetypeTrafficCone";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

export const TRAFFIC_CONE_NIGHT_COLLARS: readonly AutoMovieArchetypeTrafficCone.ICollar[] = [
  { below: 3.5 * AutoMovieArchetypeUnits.INCH, height: 6 * AutoMovieArchetypeUnits.INCH },
  { below: 11.5 * AutoMovieArchetypeUnits.INCH, height: 4 * AutoMovieArchetypeUnits.INCH },
];
