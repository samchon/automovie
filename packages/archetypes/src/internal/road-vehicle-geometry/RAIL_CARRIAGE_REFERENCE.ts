import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";

/** Outside width and floor height above rail in metres, reference §II.C.3. */
export const RAIL_CARRIAGE_REFERENCE: Readonly<AutoMovieArchetypeRailCarriage.IReference> =
  {
    width: 126 * AutoMovieArchetypeUnits.INCH,
    floor: 40 * AutoMovieArchetypeUnits.INCH,
  };
