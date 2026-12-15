import type { IAutoMovieMotionLegged } from "@automovie/interface";

import { AutoMovieMotionLegged } from "../../../primitives/legged/quadruped/AutoMovieMotionLegged";
import type { AutoMovieMotionQuadruped } from "../../../primitives/legged/quadruped/AutoMovieMotionQuadruped";

/** Turn the head of a square-standing animal on cue and optionally sit. */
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
