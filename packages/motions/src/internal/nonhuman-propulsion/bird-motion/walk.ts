import type { IAutoMovieMotionLegged } from "@automovie/interface";
import { AutoMovieMotionLegged } from "../../../legged";
import type { AutoMovieMotionBird } from "../../../entity/AutoMovieMotionBird";

/**
 * Walk a bird along its course with alternating planted feet.
 *
 * The rig declares `leftFoot` and `rightFoot` as its planting effectors.
 * The right foot lands half a stride after the left. Supply the species'
 * observed speeds, stride times and contact durations, with at least half
 * a stride of bearing in each row. The legged command prepares both
 * placements and publishes their contact cues. Wings stay at rig rest.
 *
 * @param props The bird, walking measurements and prepared ground course.
 * @returns The posed walk and its footfalls or the legged refusal.
 * @see AutoMovieMotionLegged.move
 * @see https://doi.org/10.1111/j.1469-7998.1991.tb04794.x Gatesy and Biewener's measured avian stride and duty factors.
 */
export function walk<Link extends string>(
  props: AutoMovieMotionBird.IWalk<Link>,
): IAutoMovieMotionLegged.IMoveResult<"walk", AutoMovieMotionBird.WalkFoot, Link> {
  const { gait, reference, ...motion }: AutoMovieMotionBird.IWalk<Link> = props;
  return AutoMovieMotionLegged.move<"walk", AutoMovieMotionBird.WalkFoot, Link>({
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
  });
}
