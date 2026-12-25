import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";

/**
 * Rail transfer-seat guidance gives the scenic seat contact height above the
 * finished floor.
 */
export const RAIL_CARRIAGE_BANDS: Readonly<
  Record<AutoMovieArchetypeRailCarriage.Dimension, IAutoMovieModelBand>
> = {
  seatHeight: AutoMovieArchetypeBand.metres(
    17 * AutoMovieArchetypeUnits.INCH,
    19 * AutoMovieArchetypeUnits.INCH,
    {
      type: "web",
      title: "U.S. Access Board RVAA Committee Final Report, Appendix §V.1, Transfer Seat Details",
      address: "https://www.access-board.gov/advisory-committee-reports/rail/rvaac-report/#v-transfer-seat-details",
    },
  ),
};
