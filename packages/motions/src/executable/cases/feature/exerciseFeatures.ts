import type { IAutoMovieMotionHumanExercise } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A standing exercise reaches the bottom of each of its three repetitions in
 * turn and ends standing.
 */
export function exerciseFeatures(): readonly IMotionFeatureCase[] {
  return KINDS.map(
    (kind): IMotionFeatureCase => ({
      name: `exercise-${kind}`,
      performers: [{ subject: "a", body: "m-average" }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "exercise",
        template: AutoMovieMotionHumanWorkout.exercise,
        params: { kind, count: 3 },
      }).node,
      promises: [
        { type: "order", instants: ["bottom1", "bottom2", "bottom3"] },
        { type: "end", base: "standing" },
      ],
    }),
  );
}

/** The standing exercises. */
const KINDS = [
  "squat",
  "lunge",
  "lungeTwist",
  "splitSquat",
  "highKnees",
  "buttKicks",
  "jumpingJack",
] as const satisfies readonly IAutoMovieMotionHumanExercise.Kind[];
