import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeShuttlecock } from "../../models/sport/ball/AutoMovieArchetypeShuttlecock";
import { SHUTTLECOCK_BANDS } from "./SHUTTLECOCK_BANDS";
import { SHUTTLECOCK_FEATHERS } from "./SHUTTLECOCK_FEATHERS";
import { SHUTTLECOCK_UNITS } from "./SHUTTLECOCK_UNITS";
import { declareShuttlecock } from "./declareShuttlecock";

/** Draw and compile a feathered badminton shuttlecock. */
export function createShuttlecockArchetype(
  params: AutoMovieArchetypeShuttlecock.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShuttlecock.Affordance,
  AutoMovieArchetypeShuttlecock.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "shuttlecock",
    units: SHUTTLECOCK_UNITS,
    seed,
    fixed: params,
    bands: SHUTTLECOCK_BANDS,
    laws: {
      // Half a sector chord is r*sin(theta/2), as K12 LibreTexts §2.5.8
      // derives (https://k12.libretexts.org/Bookshelves/Mathematics/Trigonometry/02%3A_Trigonometric_Ratios/2.05%3A_Radians/2.5.08%3A_Length_of_a_Chord);
      // BWF §2.2.1 specifies 16 feathers. The 0.96 vane fill is retained from
      // this model's existing design estimate.
      vaneTipHalfChord: {
        terms: [
          {
            factor: (0.96 * Math.sin(Math.PI / SHUTTLECOCK_FEATHERS)) / 2,
            powers: { skirtDiameter: 1 },
          },
        ],
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareShuttlecock(dimensions.value, params.id),
  );
}
