import type { IAutoMovieMotionLegged } from "@automovie/interface";
import { AutoMovieMotionLegged } from "../../../legged/AutoMovieMotionLegged";
import type { AutoMovieMotionQuadruped } from "../../../legged/AutoMovieMotionQuadruped";

/**
 * Turn the head of a square-standing animal on cue and optionally sit.
 *
 * `stand1` and `stand2` bound the neutral hold. `stand3` marks the focused
 * pose. When `seated` is supplied, `sit4` marks the supported sit and keeps
 * the same local head turn. Supply the angles for the rig and shot.
 *
 * @param props The body, ground, film seconds and authored joint angles.
 * @returns The entity plan or the refusal from `AutoMovieMotionLegged.pose`.
 */
export function attend<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  props: AutoMovieMotionQuadruped.IAttend<Gait, Effector, Link>,
): IAutoMovieMotionLegged.IPoseResult<Link> {
  const { entity, table, body, ground, start, cue, focused, turns, seated } =
    props;
  const keys: IAutoMovieMotionLegged.IPoseKey<Effector, Link>[] = [
    { time: start, posture: "stand", stop: true },
    { time: cue, posture: "stand", stop: true },
    { time: focused, posture: "stand", turns, stop: true },
  ];
  if (seated !== undefined)
    keys.push({ time: seated, posture: "sit", turns, stop: true });
  return AutoMovieMotionLegged.pose<Gait, Effector, Link>({
    entity,
    table,
    body,
    ground,
    keys,
  });
}
