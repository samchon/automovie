import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

/** Resolve a named fixture root once after its placement proves rest. */
export function prepareCustodyFixtureFrame(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget | undefined,
  end: number,
): IAutoMovieMotionFrameTargetWorld | undefined {
  if (
    target?.type !== "root" ||
    target.entity === undefined ||
    target.entity === context.subject
  )
    return undefined;
  let reader: IAutoMovieMotionHumanPropReader;
  try {
    reader = context.prop(target.entity);
  } catch {
    // The root target may name another performer or an independent entity.
    return undefined;
  }
  if (
    reader.prop.fixed !== true ||
    reader.restsThrough?.(context.offset + end) !== true
  )
    return undefined;
  return { type: "world", transform: reader.frame(context.offset) };
}
