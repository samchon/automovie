import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieHumanLimbGoal } from "@automovie/interface";

import type { LockedGoal as HumanContactWindowLockedGoal } from "./LockedGoal";
import { RATE as HUMAN_CONTACT_WINDOW_RATE } from "./RATE";

/**
 * A leg's goal moved by its foot's lock offset at an action second.
 */
export function prepareLockedGoal(
  offsets: readonly IAutoMovieVector3[],
  end: number,
): HumanContactWindowLockedGoal {
  const last: number = offsets.length - 1;
  const interpolate: ((u: number) => IAutoMovieVector3)[] = offsets
    .slice(0, last)
    .map(
      (offset: IAutoMovieVector3, index: number) =>
        AutoMovieEngineVector3.prepareLerp(offset, offsets[index + 1]!),
    );
  return (
    goal: IAutoMovieHumanLimbGoal,
    t: number,
  ): IAutoMovieHumanLimbGoal => {
    const sample: number = Math.min(
      last,
      Math.max(0, Math.min(t, end) * HUMAN_CONTACT_WINDOW_RATE),
    );
    const k: number = Math.min(last - 1, Math.floor(sample));
    const offset: IAutoMovieVector3 = interpolate[k]!(sample - k);
    return {
      ...goal,
      point: AutoMovieEngineVector3.add(goal.point, offset),
      bend: AutoMovieEngineVector3.add(goal.bend, offset),
    };
  };
}
