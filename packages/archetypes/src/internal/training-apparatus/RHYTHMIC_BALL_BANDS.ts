import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeRhythmicBall } from "../../models/gym/AutoMovieArchetypeRhythmicBall";
import { RHYTHMIC_BALL_NORMS_SOURCE } from "./RHYTHMIC_BALL_NORMS_SOURCE";

/** The band of each rhythmic gymnastics ball dimension. */
export const RHYTHMIC_BALL_BANDS: Readonly<
  Record<"diameter", IAutoMovieModelBand>
> = {
  diameter: AutoMovieArchetypeBand.metres(0.18, 0.2, RHYTHMIC_BALL_NORMS_SOURCE),
};
