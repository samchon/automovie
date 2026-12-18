import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/** What a bag, case or toolbox carried by hand or on the back holds. */
const CARRIED: IAutoMovieModelBand = AutoMovieArchetypeBand.of(
  "kg",
  0,
  16,
  "HSE INDG143 Figure 1, 16 kg for a load held close to the body below the elbow by a woman (https://www.hse.gov.uk/pubns/indg143.pdf)",
);

/** The load each kind of bag carries. */
export const BAG_LOADS: Readonly<
  Record<"carried" | "suitcase", IAutoMovieModelBand>
> = {
  carried: CARRIED,
  suitcase: AutoMovieArchetypeBand.of(
    "kg",
    0,
    32 - 4.3,
    "IATA's 32 kg piece limit (https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/) less the heaviest empty case of 4.3 kg",
  ),
};
