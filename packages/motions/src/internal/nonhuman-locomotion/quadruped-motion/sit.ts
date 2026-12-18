import type { IAutoMovieMotionLegged } from "@automovie/interface";

import { prepareQuadrupedPose } from "./prepareQuadrupedPose";
import type { AutoMovieMotionQuadruped } from "../../../primitives/legged/quadruped/AutoMovieMotionQuadruped";

/** Lower a square-standing animal to its haunches. */
export function sit<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: AutoMovieMotionQuadruped.ITransition<Gait, Effector, Link>,
): IAutoMovieMotionLegged.IPoseResult<Link> {
  const { entity, table, body, ground, start, end, seatedTurns } = props;
  return prepareQuadrupedPose<Gait, Effector, Link>({
    entity,
    table,
    body,
    ground,
    keys: [
      { time: start, posture: "stand", stop: true },
      { time: end, posture: "sit", turns: seatedTurns, stop: true },
    ],
  });
}
