import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/** Read the first support that bears the specified part at entry. */
export function readHumanEntrySupport(
  context: IAutoMovieMotionHumanActionContext,
  part: IAutoMovieMotionHumanContactWindow["part"],
): IAutoMovieMotionHumanEntryState.ISupport | null {
  return (
    context.entry.supports.find(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part === part,
    ) ?? null
  );
}
