import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/** Bind a prop for a Frame measure that reports absence as data. */
export function readHumanFrameProp(
  context: IAutoMovieMotionHumanActionContext,
  subject: string,
): IAutoMovieMotionHumanPropReader | undefined {
  try {
    return context.prop(subject);
  } catch {
    return undefined;
  }
}
