import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/*
 * A prop the context reads, or none for an id the performance does not place.
 */
export function humanClearanceSubjectsPropOf(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): IAutoMovieMotionHumanPropReader | undefined {
  try {
    return context.prop(id);
  } catch {
    return undefined;
  }
}
