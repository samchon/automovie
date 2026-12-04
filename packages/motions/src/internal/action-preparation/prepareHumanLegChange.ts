import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanChangeKey } from "../../compose/prepared/IHumanChangeKey";
import type { IHumanLegKey } from "../../compose/prepared/IHumanLegKey";
import { prepareHumanLegTrack } from "../../compose/prepared/prepareHumanLegTrack";

/*
 * A leg a change plants, closed on its goals' ankles while the trunk moves; a
 * key without a goal keeps the goal nearest before it.
 */
export function prepareHumanLegChange(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IHumanChangeKey[],
  side: AutoMovieHumanSide,
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const limb: AutoMovieHumanLimb = side === "left" ? "leftLeg" : "rightLeg";
  const entered: IAutoMovieQuaternion = context.entry.feet[side].rotation;
  const goaled: readonly IHumanLegKey[] = keys.flatMap(
    ({ type, time, changed }: IHumanChangeKey): IHumanLegKey[] => {
      const goal: IAutoMovieHumanLimbGoal | undefined = changed.limbs[limb];
      return goal === undefined
        ? []
        : [
            {
              type,
              time,
              ankle: goal.point,
              rotation: goal.rotation ?? entered,
            },
          ];
    },
  );
  return goaled.length === 0
    ? []
    : [
        prepareHumanLegTrack(context, {
          side,
          keys: goaled,
          start,
          end,
        }),
      ];
}
