import type {
  IAutoMovieMotionHumanCue,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { orderCues } from "./orderCues";

/** Place published instants under their labels, or under the kept labels only. */
export function placeInstantCues(
  source: IAutoMovieMotionHumanCue.IInstants,
  names?: readonly string[],
): IAutoMovieScheduleCue[] {
  return orderCues(
    source.instants.flatMap(
      ({
        label,
        time,
      }: IAutoMovieMotionHumanCue.IInstantsInstant): IAutoMovieScheduleCue[] =>
        names === undefined || names.includes(label)
          ? [{ name: label, time }]
          : [],
    ),
  );
}
