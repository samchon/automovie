import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBall } from "../../../../templates/gym/AutoMovieArchetypeExerciseBall";
import { declareMirrorSymmetry } from "../animal-parts/declareMirrorSymmetry";
import { MEASURE } from "../authored-measures/MEASURE";
import { EXERCISE_BALL_DRESSES } from "../ball-equipment/EXERCISE_BALL_DRESSES";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import { declareRestingBall } from "../sport-parts/declareRestingBall";
import { dressOf } from "../sport-parts/dressOf";
import { EXERCISE_BALL_COLORS } from "../strength-equipment/EXERCISE_BALL_COLORS";

/**
 * A ball to sit on, lie over, lift or throw.
 *
 * Its crown is taken as a level patch half as broad as the ball, and each of two hands closes
 * on the whole ball from its own side.
 */
export function declareExerciseBallPart({
  fill = "air",
  diameter = 0.65,
  massKg = 1.2,
  material = "plastic",
  color = EXERCISE_BALL_COLORS[fill],
  squeeze,
  drawing = squeeze === undefined ? dressOf(EXERCISE_BALL_DRESSES[fill], "ball") : undefined,
  rebound,
  ...traits
}: AutoMovieArchetypeExerciseBall.IPartParams = {}): IAutoMoviePartAssembly {
  const radius: IStandingBodies.Measure = MEASURE.times(0.5, diameter);
  const palm = (turn: IStandingBodies.Turn): IStandingBodies.ISite => ({
    at: [0, radius, 0],
    turn,
    surface: { type: "span", length: radius, radius },
  });
  const base: IAutoMoviePartAssembly = declareRestingBall({
    ...traits,
    ...(squeeze !== undefined ? { yields: squeeze } : {}),
    shape: "sphere",
    diameter,
    massKg,
    material,
    hollow: fill === "air",
    color,
    drawing,
    sites: {
      leftGrip: palm(PART_FRAMES.Y_TO_POS_X),
      rightGrip: palm(PART_FRAMES.Y_TO_NEG_X),
      top: {
        at: [0, diameter, 0],
        surface: { type: "rectangle", width: radius, depth: radius },
      },
      seat: frontEdgeSeat([0, diameter, MEASURE.times(0.5, radius)], radius, radius),
    },
    rig: { symmetries: [declareMirrorSymmetry([["leftGrip", "rightGrip"]])] },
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
