import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { isPerformer } from "./isPerformer";

/**
 * The frame a contact bears on, from the target's innermost reference: a
 * prop's site or root is that prop, a performer's link or site that person,
 * anything else the ground under it.
 */
export function supportOf(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanContactWindow.ISupport {
  if (target.type === "offset") return supportOf(context, target.of);
  if (
    target.type === "site" ||
    target.type === "root" ||
    target.type === "link"
  ) {
    const entity: string = target.entity ?? context.subject;
    // A person's link is a humanoid bone, a site a body region, the root the
    // hips.
    if (isPerformer(context, entity))
      return target.type === "site"
        ? {
            kind: "person",
            subject: entity,
            type: "region",
            region: target.site as AutoMovieHumanoidRegion,
          }
        : {
            kind: "person",
            subject: entity,
            type: "bone",
            bone: (target.type === "link"
              ? target.link
              : "hips") as AutoMovieHumanoidBone,
          };
    return target.type === "site"
      ? { kind: "prop", subject: entity, point: target.site, carries: false }
      : { kind: "prop", subject: entity, carries: false };
  }
  return { kind: "ground" };
}
