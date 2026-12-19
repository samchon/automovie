import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";
import { SKATEBOARD_POWELL_SOURCE } from "../wearable-geometry/SKATEBOARD_POWELL_SOURCE";
import { SKATEBOARD_TRUCK_SOURCE } from "../wearable-geometry/SKATEBOARD_TRUCK_SOURCE";
import { SKATEBOARD_VENEER_SOURCE } from "../wearable-geometry/SKATEBOARD_VENEER_SOURCE";
import { SKATEBOARD_WHEEL_SOURCE } from "../wearable-geometry/SKATEBOARD_WHEEL_SOURCE";

/** The band of each free skateboard dimension. */
export const SKATEBOARD_BANDS: Readonly<
  Record<AutoMovieArchetypeSkateboard.Free, IAutoMovieModelBand>
> = {
  thickness: AutoMovieArchetypeBand.metres(
    (7 / 16) * AutoMovieArchetypeUnits.INCH,
    (7 / 16) * AutoMovieArchetypeUnits.INCH,
    `${SKATEBOARD_POWELL_SOURCE}: seven plies, each 1/16 in by ${SKATEBOARD_VENEER_SOURCE}`,
  ),
  truck: AutoMovieArchetypeBand.metres(
    55 * AutoMovieArchetypeUnits.MILLIMETRE,
    55 * AutoMovieArchetypeUnits.MILLIMETRE,
    SKATEBOARD_TRUCK_SOURCE,
  ),
  wheel: AutoMovieArchetypeBand.metres(
    52 * AutoMovieArchetypeUnits.MILLIMETRE,
    52 * AutoMovieArchetypeUnits.MILLIMETRE,
    SKATEBOARD_WHEEL_SOURCE,
  ),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    3,
    4,
    AutoMovieArchetypeBand.TYPICAL_MASS,
    true,
  ),
};
