import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import type { IHumanChangeKey } from "./IHumanChangeKey";
import type { IHumanLegKey } from "./IHumanLegKey";
import { prepareHumanLegTrack } from "./prepareHumanLegTrack";

/*
 * A leg a change plants, closed on its goals' ankles while the trunk moves; a
 * key without a goal keeps the goal nearest before it.
 */
export function prepareHumanLegChange(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanChangeKey[],
  side: AutoMovieHumanSide,
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const goaled: readonly IHumanLegKey[] = keys.flatMap(
    (key: IHumanChangeKey): IHumanLegKey[] => {
      const goal: IAutoMovieHumanLimbGoal | undefined =
        key.changed.limbs[`${side}Leg`];
      return goal === undefined
        ? []
        : [
            {
              type: key.type,
              time: key.time,
              ankle: goal.point,
              rotation: goal.rotation ?? context.entry.feet[side].rotation,
            },
          ];
    },
  );
  return goaled.length === 0
    ? []
    : [prepareHumanLegTrack(context, { side, keys: goaled, from, to })];
}
