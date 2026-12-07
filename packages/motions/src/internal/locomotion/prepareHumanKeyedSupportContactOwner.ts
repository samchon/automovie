import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

export function prepareHumanKeyedSupportContactOwner(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanPreparedContact["support"] {
  if (target.type === "offset" || target.type === "turn") return prepareHumanKeyedSupportContactOwner(context, target.of);
  if (target.type !== "root" && target.type !== "site" && target.type !== "link")
    return { kind: "ground" };
  const subject: string = target.entity ?? context.subject;
  try {
    context.performer(subject);
    return target.type === "site"
      ? {
          kind: "person",
          subject,
          type: "region",
          region: target.site as AutoMovieHumanoidRegion,
        }
      : {
          kind: "person",
          subject,
          type: "bone",
          bone: target.type === "link"
            ? target.link as AutoMovieHumanoidBone
            : "hips",
        };
  } catch (error: unknown) {
    if (!(error instanceof Error)) throw error;
    return target.type === "site"
      ? { kind: "prop", subject, point: target.site }
      : { kind: "prop", subject };
  }
}
