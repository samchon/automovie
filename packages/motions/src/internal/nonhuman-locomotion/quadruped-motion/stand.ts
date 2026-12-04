import type { IAutoMovieMotionLegged } from "@automovie/interface";
import { AutoMovieMotionLegged } from "../../../legged/AutoMovieMotionLegged";
import type { AutoMovieMotionQuadruped } from "../../../legged/AutoMovieMotionQuadruped";

/**
 * Rise from the haunches to a square stand.
 *
 * Give the same ground and seated turns as the preceding sit to match its
 * seated endpoint. The plan holds its standing pose after `end`. At the
 * keys it publishes `sit1` and `stand2`.
 *
 * @returns The entity plan or the refusal from `AutoMovieMotionLegged.pose`.
 */
export function stand<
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
      { time: start, posture: "sit", turns: seatedTurns, stop: true },
      { time: end, posture: "stand", stop: true },
    ],
  });
}
