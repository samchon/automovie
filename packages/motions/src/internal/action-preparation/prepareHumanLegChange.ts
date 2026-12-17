import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import type { IHumanLegKey } from "../prepared-tracks/IHumanLegKey";
import { prepareHumanLegTrack } from "../prepared-tracks/prepareHumanLegTrack";

/**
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
  if (goaled.length === 0) return [];
  const retained: boolean = keys.every((
    { beneath, changed }: IHumanChangeKey,
  ): boolean => {
    const prior: IAutoMovieHumanLimbGoal | undefined = beneath.limbs[limb];
    const next: IAutoMovieHumanLimbGoal | undefined = changed.limbs[limb];
    if (prior === undefined || next === undefined || prior.on !== next.on)
      return false;
    const a: IAutoMovieQuaternion = prior.rotation ?? entered;
    const b: IAutoMovieQuaternion = next.rotation ?? entered;
    return prior.point.x === next.point.x && prior.point.y === next.point.y &&
      prior.point.z === next.point.z &&
      a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
  });
  return [
    {
      ...prepareHumanLegTrack(context, { side, keys: goaled, start, end }),
      ...(retained ? { retainsSupport: true } : {}),
    },
  ];
}
