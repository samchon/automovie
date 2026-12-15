import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../vehicles/rail/AutoMovieArchetypeRailCarriage";

/** Outside width and floor height above rail in metres, reference §II.C.3. */
export const RAIL_CARRIAGE_REFERENCE: Readonly<AutoMovieArchetypeRailCarriage.IReference> =
  {
    width: 126 * AutoMovieArchetypeUnits.INCH,
    floor: 40 * AutoMovieArchetypeUnits.INCH,
  };
