import type { IAutoMovieMotionLegged } from "@automovie/interface";

import { AutoMovieMotionLegged } from "../../../primitives/legged/quadruped/AutoMovieMotionLegged";
import type { AutoMovieMotionQuadruped } from "../../../primitives/legged/quadruped/AutoMovieMotionQuadruped";

/**
 * Roll the selected free links while standing square.
 *
 * @see https://doi.org/10.1098/rsif.2012.0429 for axial roll measurements (fig. 1b).
 */
export function shake<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: AutoMovieMotionQuadruped.IShake<Gait, Effector, Link>,
): IAutoMovieMotionLegged.IPoseResult<Link> {
  const { entity, table, body, ground, window } = props;
  return AutoMovieMotionLegged.pose<Gait, Effector, Link>({
    entity,
    table,
    body,
    ground,
    keys: [
      { time: window.start, posture: "stand", stop: true },
      { time: window.end, posture: "stand", stop: true },
    ],
    shakes: [window],
  });
}
