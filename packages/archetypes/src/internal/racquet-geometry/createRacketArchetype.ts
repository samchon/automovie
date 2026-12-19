import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRacket } from "../../models/sport/equipment/AutoMovieArchetypeRacket";
import { RACKET_BANDS } from "./RACKET_BANDS";
import { RACKET_UNITS } from "./RACKET_UNITS";
import { declareRacket } from "./declareRacket";

/** Draw and compile a racket or a table tennis bat. */
export function createRacketArchetype(
  params: AutoMovieArchetypeRacket.IParams,
  seed?: number,
): AutoMovieArchetypeRacket.IResult {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRacket.Dimension,
    { kind: AutoMovieArchetypeRacket.Kind }
  >({
    family: "racket",
    units: RACKET_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          tennis: { bands: RACKET_BANDS.tennis },
          badminton: { bands: RACKET_BANDS.badminton },
          squash: { bands: RACKET_BANDS.squash },
          tableTennis: { bands: RACKET_BANDS.tableTennis },
          padel: { bands: RACKET_BANDS.padel },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareRacket(dimensions.value, params.id));
}
