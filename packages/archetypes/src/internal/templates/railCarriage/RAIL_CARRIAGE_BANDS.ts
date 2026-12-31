import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { INCH } from "./INCH";
import type { RailCarriageDimension } from "./RailCarriageDimension";

export const RAIL_CARRIAGE_BANDS: Readonly<Record<RailCarriageDimension, IAutoMovieModelBand>> = {
  seatHeight: AutoMovieArchetypeDraw.band("m", 17 * INCH, 19 * INCH, {
    type: "web",
    title: "U.S. Access Board RVAA Committee Final Report, Appendix §V.1, Transfer Seat Details",
    address: "https://www.access-board.gov/advisory-committee-reports/rail/rvaac-report/#v-transfer-seat-details",
  }),
};
