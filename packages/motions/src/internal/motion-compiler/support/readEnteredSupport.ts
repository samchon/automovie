import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/** The support a part was entered on, at the region named or anywhere on the part. */
export function readEnteredSupport(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry">,
  part: IAutoMovieMotionHumanEntryState.ISupport["part"],
  region?: AutoMovieHumanoidRegion,
): IAutoMovieMotionHumanEntryState.ISupport | undefined {
  const borne: readonly IAutoMovieMotionHumanEntryState.ISupport[] =
    context.entry.supports.filter((support) => support.part === part);
  return (
    (region === undefined
      ? undefined
      : borne.find((support) => support.region === region)) ?? borne[0]
  );
}
