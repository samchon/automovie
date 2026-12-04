import type { IAutoMovieMotionLegged } from "@automovie/interface";
import { AutoMovieMotionLegged } from "../../../legged/AutoMovieMotionLegged";
import type { AutoMovieMotionQuadruped } from "../../../legged/AutoMovieMotionQuadruped";

/**
 * Lower a square-standing animal to its haunches.
 *
 * Provide a pelvis effector and four reachable paw or hoof plants. The
 * plan holds its seated pose after `end`. At the keys it publishes
 * `stand1` and `sit2`.
 *
 * @returns The entity plan or the refusal from `AutoMovieMotionLegged.pose`.
 */
export function sit<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: AutoMovieMotionQuadruped.ITransition<Gait, Effector, Link>,
): IAutoMovieMotionLegged.IPoseResult<Link> {
  const { entity, table, body, ground, start, end, seatedTurns } = props;
  return AutoMovieMotionLegged.pose<Gait, Effector, Link>({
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
