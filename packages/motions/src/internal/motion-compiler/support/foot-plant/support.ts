import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * The contact's support: the prop or performer whose site the foot stands
 * on, or the ground.
 */
export function support(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanContactWindow.ISupport {
  return target.type === "site"
    ? {
        kind: "prop",
        subject: target.entity ?? context.subject,
        point: target.site,
        carries: false,
      }
    : { kind: "ground" };
}
