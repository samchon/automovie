import { HANGING } from "../whole-body/HANGING";
import type { floorWays } from "../whole-body/floorWays";
import { limbsBent } from "../whole-body/limbsBent";
import type { IExerciseCourse } from "./IExerciseCourse";
import type { exerciseBody } from "./exerciseBody";

/**
 * The elbows bend until they are square, and press the body up again: `bottom<n>` and `top<n>`.
 *
 * @param way Where hands and feet go, and what else differs on the way into the front support.
 * @param line Degrees of the hips and the knees, which stay. One straight line when absent.
 */
export function pushUp(p: exerciseBody.IBody, way: Omit<floorWays.IPlank, "pose">, line: Pick<limbsBent.IDegrees, "hip" | "knee"> = { hip: 0, knee: 0 }): IExerciseCourse {
  const pose = (elbow: number): floorWays.IPose => ({ hips: null, arms: HANGING, hands: { left: {}, right: {} }, bends: limbsBent({ ...line, elbow }) });
  const [top, bottom] = [pose(5), pose(90)];
  const down: floorWays.IWay = p.floor.plank({ ...way, pose: top });
  return {
    positions: [...down.positions, ...p.times(2).flatMap((n) => [{ ...bottom, name: `bottom${n}`, arrives: 0.7 }, { ...top, name: `top${n}`, arrives: 0.7 }])],
    contacts: [...down.contacts, ...["leftPalm", "rightPalm", "leftToePads", "rightToePads"].map((part) => down.on(part, null))], balanced: down.balanced,
  };
}
