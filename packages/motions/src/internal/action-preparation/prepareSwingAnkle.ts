import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedRoot,
} from "@automovie/interface";

import type { IHumanShuffleSpan } from "../locomotion-shuffle/IHumanShuffleSpan";
import { prepareShuffleBone } from "../locomotion-shuffle/prepareShuffleBone";
import { prepareSwingAnkleAt } from "./prepareSwingAnkleAt";

/** Pitch a swinging foot within its unloaded range and retain its sole height. */
export function prepareSwingAnkle(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  root: IAutoMovieMotionHumanPreparedRoot,
  anchor: "sole" | "forefoot" = "sole",
): (
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  time: number,
  window: IHumanShuffleSpan,
) => IAutoMovieMotionHumanFoot.IPlacement {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const hip: ReturnType<typeof prepareShuffleBone> =
    prepareShuffleBone(context, root, `${side}UpperLeg`);
  const range: ReturnType<typeof prepareSwingAnkleAt> =
    prepareSwingAnkleAt(body, side, entry.feet[side].rotation, anchor);
  return (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    time: number,
    { start, end }: IHumanShuffleSpan,
  ): IAutoMovieMotionHumanFoot.IPlacement =>
    time <= start || time >= end
      ? foot
      : range(foot, (time - start) / (end - start), hip(time).position);
}
