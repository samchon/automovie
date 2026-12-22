import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { GOLF_CLUB_BANDS } from "./GOLF_CLUB_BANDS";
import { GOLF_CLUB_UNITS } from "./GOLF_CLUB_UNITS";
import { declareGolfClub } from "./declareGolfClub";

/** Declare a golf club. */
export function createGolfClubArchetype(
  params: AutoMovieArchetypeGolfClub.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGolfClub.Affordance,
  AutoMovieArchetypeGolfClub.Dimension
> {
  return declareGolfClub({
    family: "golfClub",
    units: GOLF_CLUB_UNITS,
    seed,
    fixed: params,
    limits: {
      headWidth: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured headWidth of the selected equipment" },
      headDepth: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured headDepth of the selected equipment" },
      gripDiameter: { unit: "m", minimum: 0, open: "minimum", maximum: 1.75 * AutoMovieArchetypeUnits.INCH, required: true, source: "R&A Equipment Rules 2.3b(iii), grip diameter" },
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measured mass of the selected equipment" },
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          driver: { bands: GOLF_CLUB_BANDS.driver },
          iron: { bands: GOLF_CLUB_BANDS.iron },
          putter: { bands: GOLF_CLUB_BANDS.putter },
        },
      },
    },
  }, params);
}
