import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanFitTargetsFrame } from "./IHumanFitTargetsFrame";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";
import { prepareHumanFitTargetsExpressed } from "./prepareHumanFitTargetsExpressed";

/**
 * Read each new goal frame on its actual anchor, sharing that same inverse with
 * the current model's relative twists.
 */
export function prepareHumanFitTargetsFrame(
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget,
  k: number,
): (r: IHumanFitTargetsReading) => IHumanFitTargetsFrame {
  if (target.on === undefined)
    return target.frame === undefined
      ? (r: IHumanFitTargetsReading): IHumanFitTargetsFrame => ({
          point: r.points[k]!,
          turn: r.turns[k]!,
        })
      : prepareHumanFitTargetsExpressed(k)(
          target.frame.position,
          target.frame.rotation,
        );
  const index: number = AutoMovieEngineBoneIndex[target.on];
  const absent: string = `Target anchor ${target.on} is absent`;
  const expressed = prepareHumanFitTargetsExpressed(k, target.on);
  return (r: IHumanFitTargetsReading): IHumanFitTargetsFrame => {
    const anchor: IAutoMovieResolvedBone | undefined = r.bones[index];
    if (anchor === undefined) throw new Error(absent);
    return expressed(anchor.worldPosition, anchor.worldRotation)(r);
  };
}
