import type { IAutoMovieMotionLegged } from "@automovie/interface";
import { AutoMovieMotionLegged } from "../../../legged/AutoMovieMotionLegged";
import type { AutoMovieMotionQuadruped } from "../../../legged/AutoMovieMotionQuadruped";

/**
 * Roll the selected free links while standing square.
 *
 * The links must turn freely outside the support chains. The roll tapers
 * to rest at the window boundaries, published as `stand1` and `stand2`.
 * Supply the rate and amplitude for the animal and the shot. Dickerson,
 * Mills and Hu (2012), doi:10.1098/rsif.2012.0429, fig. 1b, measures axial roll.
 *
 * @returns The entity plan or the refusal from `AutoMovieMotionLegged.pose`.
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
