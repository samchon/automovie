import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/** Bind the seated body's declared chair as a fixed external collider. */
export function prepareWardrobeFootSeat(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanColliders.IExternal | undefined {
  const bearing: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    context.entry.supports.find(({ kind }): boolean => kind === "seat");
  if (bearing?.support.kind !== "prop") return undefined;
  const chair: IAutoMovieMotionHumanPropReader = context.prop(bearing.support.subject);
  return {
    subject: chair.prop.subject,
    part: "seat",
    pose: chair.frame(context.entry.time),
    shapes: chair.prop.shapes ?? [],
    rigid: true,
  };
}
