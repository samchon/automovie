import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

/**
 * The permissible diameter and minimum mass of a rhythmic ball.
 */
const RHYTHMIC_BALL_NORMS_SOURCE: string = "World Gymnastics Apparatus Norms, RG 4 (https://www.gymnastics.sport/publicdir/rules/files/en_Apparatus%20Norms.pdf)";

/** The band of each rhythmic gymnastics ball dimension. */
export const RHYTHMIC_BALL_BANDS: Readonly<
  Record<"diameter", IAutoMovieModelBand>
> = {
  diameter: AutoMovieArchetypeBand.metres(0.18, 0.2, RHYTHMIC_BALL_NORMS_SOURCE),
};
