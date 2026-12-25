import { HANGING } from "../whole-body/HANGING";
import type { floorWays } from "../whole-body/floorWays";
import type { IExerciseCourse } from "./IExerciseCourse";
import type { exerciseBody } from "./exerciseBody";

/**
 * The elbows bend until they are square, and press the body up again: `bottom<n>` and `top<n>`.
 *
 * @param way What differs of the front support.
 * @param low Hips and chest at the bottom.
 * @param up Legs from the ground to the chest there.
 */
export function pushUp(p: exerciseBody.IBody, way: floorWays.IPlank, low: Pick<IExerciseCourse.IPose, "hips" | "chest">, up: number): IExerciseCourse {
  const down: floorWays.IWay = p.floor.plank(way);
  const [top, bottom]: readonly [IExerciseCourse.IPose, IExerciseCourse.IPose] = [way.pose ?? p.floor.front(), { ...low, arms: HANGING, hands: { left: {}, right: {} }, feet: [p.floor.chestUp(p.leg(up))] }];
  return {
    positions: [...down.positions, ...p.times(2).flatMap((n) => [{ ...bottom, name: `bottom${n}`, arrives: 0.7 }, { ...top, name: `top${n}`, arrives: 0.7 }])],
    contacts: [...down.contacts, ...["leftPalm", "rightPalm", "leftToePads", "rightToePads"].map((part) => down.on(part, null))], balanced: down.balanced,
  };
}
