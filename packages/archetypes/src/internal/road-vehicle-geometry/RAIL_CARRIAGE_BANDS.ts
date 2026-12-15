import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRailCarriage } from "../../vehicles/rail/AutoMovieArchetypeRailCarriage";

/**
 * Rail transfer-seat guidance gives the scenic seat contact height above the
 * finished floor.
 */
export const RAIL_CARRIAGE_BANDS: Readonly<
  Record<AutoMovieArchetypeRailCarriage.Dimension, IAutoMovieArchetypeBand>
> = {
  seatHeight: AutoMovieArchetypeBand.metres(
    17 * AutoMovieArchetypeUnits.INCH,
    19 * AutoMovieArchetypeUnits.INCH,
    "U.S. Access Board RVAA Committee Final Report, Appendix §V.1, Transfer Seat Details (https://www.access-board.gov/advisory-committee-reports/rail/rvaac-report/#v-transfer-seat-details)",
  ),
};
