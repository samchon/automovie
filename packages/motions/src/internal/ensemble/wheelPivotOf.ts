import type {
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWalk as IHumanManoeuvreWalk } from "../locomotion/human-manoeuvre/IWalk";
import type { IWheelFront } from "./IWheelFront";
import type { WheelPivotOfSide } from "./WheelPivotOfSide";
import { local as humanFormationLocal } from "./human-formation/local";

/**
 * The wheel's pivot: the front rank's left or right file, or its centre, where
 * the members stand at the word.
 */
export function wheelPivotOf(
  manoeuvre: IAutoMovieMotionHumanManoeuvre,
  walks: readonly IHumanManoeuvreWalk[],
): IAutoMovieVector3 {
  // The front rank of the first block, its files in order.
  const front: IWheelFront[] = walks
    .map(
      (walk: IHumanManoeuvreWalk): IWheelFront => ({
        walk,
        place: humanFormationLocal(manoeuvre.from, walk.member.index),
      }),
    )
    .filter((e: IWheelFront): boolean => e.place.rank === 0 && e.place.block === 0)
    .sort((a: IWheelFront, b: IWheelFront): number => a.place.file - b.place.file);
  if (front.length === 0) return walks[0]?.start ?? { x: 0, y: 0, z: 0 };
  const side: WheelPivotOfSide = manoeuvre.pivot ?? "left";
  if (side === "centre") {
    const n: number = front.length;
    return {
      x: front.reduce((s: number, e: IWheelFront): number => s + e.walk.start.x, 0) / n,
      y: 0,
      z: front.reduce((s: number, e: IWheelFront): number => s + e.walk.start.z, 0) / n,
    };
  }
  // The layout's files run from the frame's left (file 0) to its right.
  return (side === "left" ? front[0]! : front[front.length - 1]!).walk.start;
}
