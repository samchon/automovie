import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../../../templates/gym/AutoMovieArchetypeRhythmicBall";

/** Each rhythmic gymnastics ball dimension's unit. */
export const RHYTHMIC_BALL_UNITS: Readonly<
  Record<AutoMovieArchetypeRhythmicBall.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  mass: "kg",
};
