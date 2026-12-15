import type { IAutoMovieMotionLegged } from "@automovie/interface";

import type { AutoMovieMotionBird } from "../../../primitives/entity/animal/AutoMovieMotionBird";
import { AutoMovieMotionLegged } from "../../../primitives/legged";

/**
 * Walk a bird along its course with alternating planted feet.
 *
 * @see AutoMovieMotionLegged.move
 * @see https://doi.org/10.1111/j.1469-7998.1991.tb04794.x Gatesy and Biewener's measured avian stride and duty factors.
 */
export function walk<Link extends string>(
  props: AutoMovieMotionBird.IWalk<Link>,
): IAutoMovieMotionLegged.IMoveResult<"walk", AutoMovieMotionBird.WalkFoot, Link> {
  const { gait, reference, ...motion }: AutoMovieMotionBird.IWalk<Link> = props;
  return AutoMovieMotionLegged.move<"walk", AutoMovieMotionBird.WalkFoot, Link>(
    {
      ...motion,
      table: {
        reference,
        order: ["walk"],
        limbs: [
          { effector: "leftFoot", pair: "legs", side: "left" },
          { effector: "rightFoot", pair: "legs", side: "right" },
        ],
        gaits: { walk: { ...gait, phases: { leftFoot: 0, rightFoot: 0.5 } } },
        follow: { legs: 0 },
        hysteresis: 0,
      },
    },
  );
}
