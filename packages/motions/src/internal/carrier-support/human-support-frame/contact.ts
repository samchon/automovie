import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/**
 * The support frame an entry part already bears on.
 *
 * Continuing a plant keeps that frame; a part with no declared contact starts
 * on the ground.
 *
 * @param context The displayed entry's contacts.
 * @param part The contact part being continued.
 * @returns Its support frame.
 */
export function contact(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  part: IAutoMovieMotionHumanContactWindow["part"],
): IAutoMovieMotionHumanContactWindow.ISupport {
  return (
    context.entry.supports.find(
      (support: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        support.part === part,
    )?.support ?? { kind: "ground" }
  );
}
