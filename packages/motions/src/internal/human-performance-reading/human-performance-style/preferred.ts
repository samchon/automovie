import type {
  IAutoMovieMotionHumanEffort,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

/**
 * An action's own Effort with the style's factors where it leaves them unset.
 */
export function preferred(
  own: IAutoMovieMotionHumanEffort.IEffort | undefined,
  style: IAutoMovieMotionHumanStyle,
): IAutoMovieMotionHumanEffort.IEffort {
  const effort: IAutoMovieMotionHumanEffort.IEffort = { ...own };
  const { weight, space, flow }: IAutoMovieMotionHumanStyle.IEffort =
    style.effort ?? {};
  if (weight !== undefined && effort.weight === undefined)
    effort.weight = weight;
  if (space !== undefined && effort.space === undefined) effort.space = space;
  if (flow !== undefined && effort.flow === undefined) effort.flow = flow;
  return effort;
}
