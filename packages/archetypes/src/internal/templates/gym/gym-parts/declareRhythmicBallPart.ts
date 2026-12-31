import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeRhythmicBall } from "../../../../templates/gym/AutoMovieArchetypeRhythmicBall";
import { bandMiddle } from "../authored-measures/bandMiddle";
import { EXERCISE_BALL_DRESSES } from "../ball-equipment/EXERCISE_BALL_DRESSES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { declareRestingBall } from "../sport-parts/declareRestingBall";
import { dressOf } from "../sport-parts/dressOf";
import { RHYTHMIC_BALL_BANDS } from "../training-apparatus/RHYTHMIC_BALL_BANDS";
import { TRAINING_COLORS } from "../training-apparatus/TRAINING_COLORS";

/** The rubber ball of rhythmic gymnastics, which also lies on an open palm at `push`. */
export function declareRhythmicBallPart({
  diameter = bandMiddle(RHYTHMIC_BALL_BANDS.diameter),
  // The least that the norm admits is 0.4 kg.
  massKg = 0.41,
  material = "rubber",
  color = TRAINING_COLORS.rhythmicBall.ball,
  squeeze,
  drawing = squeeze === undefined ? dressOf(EXERCISE_BALL_DRESSES.air, "ball") : undefined,
  rebound,
  ...traits
}: AutoMovieArchetypeRhythmicBall.IPartParams = {}): IAutoMoviePartAssembly {
  const base: IAutoMoviePartAssembly = declareRestingBall({
    ...traits,
    ...(squeeze !== undefined ? { yields: squeeze } : {}),
    shape: "sphere",
    diameter,
    massKg,
    material,
    hollow: true,
    color,
    drawing,
    sites: {
      push: { turn: PART_FRAMES.Y_TO_NEG_Y, surface: { type: "point" } },
    },
  });
  return traits.restitution === undefined && rebound !== undefined
    ? {
        ...base,
        flight: {
          restitution: { type: "rebound", drop: rebound.drop, rise: rebound.rise },
        },
      }
    : base;
}
