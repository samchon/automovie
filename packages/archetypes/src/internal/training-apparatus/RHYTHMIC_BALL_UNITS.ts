import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRhythmicBall } from "../../gym/AutoMovieArchetypeRhythmicBall";

/** Each rhythmic gymnastics ball dimension's unit. */
export const RHYTHMIC_BALL_UNITS: Readonly<
  Record<AutoMovieArchetypeRhythmicBall.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  diameter: "m",
  mass: "kg",
};
