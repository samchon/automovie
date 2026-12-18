import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeGolfClub } from "../../models/sport/equipment/AutoMovieArchetypeGolfClub";
import { GOLF_CLUB_BANDS } from "./GOLF_CLUB_BANDS";
import { GOLF_CLUB_UNITS } from "./GOLF_CLUB_UNITS";
import { declareGolfClub } from "./declareGolfClub";

/** Draw and compile a golf club. */
export function createGolfClubArchetype(
  params: AutoMovieArchetypeGolfClub.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGolfClub.Affordance,
  AutoMovieArchetypeGolfClub.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeGolfClub.Dimension,
    { kind: AutoMovieArchetypeGolfClub.Kind }
  >({
    family: "golfClub",
    units: GOLF_CLUB_UNITS,
    seed,
    fixed: params,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareGolfClub(dimensions.value, params.id),
  );
}
