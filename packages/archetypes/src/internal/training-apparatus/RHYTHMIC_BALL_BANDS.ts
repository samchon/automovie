import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeRhythmicBall } from "../../gym/AutoMovieArchetypeRhythmicBall";
import { RHYTHMIC_BALL_NORMS_SOURCE } from "./RHYTHMIC_BALL_NORMS_SOURCE";

/** The band of each rhythmic gymnastics ball dimension. */
export const RHYTHMIC_BALL_BANDS: Readonly<
  Record<AutoMovieArchetypeRhythmicBall.Dimension, IAutoMovieArchetypeBand>
> = {
  diameter: AutoMovieArchetypeBand.metres(0.18, 0.2, RHYTHMIC_BALL_NORMS_SOURCE),
  mass: AutoMovieArchetypeBand.of(
    "kg",
    0.4,
    0.42,
    "Provisional upper mass. World Gymnastics RG 4 and SASAKI Gym Star both give a 400 g minimum (https://www.sasakisports-onlineshop.jp/products/m20af).",
    true,
  ),
};
