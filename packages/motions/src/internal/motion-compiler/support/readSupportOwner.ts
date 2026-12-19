import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";

import { isHumanMissing } from "../../human-performance-reading/isHumanMissing";
import { prepareHumanKeyedSupportContactBodyPart as bodyPart } from "../../locomotion/prepareHumanKeyedSupportContactBodyPart";
import type { SupportTarget } from "./SupportTarget";
import { readEnteredSupport } from "./readEnteredSupport";

/**
 * Name what bears a part at a target frame.
 *
 * A target stated from another bears on the entity that other one names: an
 * offset, a turn or a patch of a surface lies on it, a place kept beside a new
 * neighbour lies on that neighbour, and a proportional place lies on whatever
 * sets its height. A frame on the performer's own body names the surface under
 * that part as the action is entered, and a place in the world the ground.
 */
export function readSupportOwner(
  context: IAutoMovieMotionHumanActionContext,
  target: SupportTarget,
): IAutoMovieMotionHumanPreparedContact["support"] {
  switch (target.type) {
    case "offset":
    case "turn":
    case "scattered":
    case "within":
    case "ring":
    case "extended":
      return readSupportOwner(context, target.of);
    case "kept":
      return readSupportOwner(context, target.to);
    case "proportional":
      return readSupportOwner(context, target.y?.from ?? target.of);
    case "surfacePatch":
      return "type" in target.of
        ? readSupportOwner(context, target.of)
        : target.of.kind === "person"
          ? {
              kind: "person",
              subject: target.of.subject,
              type: "region",
              region: target.of.region,
            }
          : { kind: "ground" };
    case "root":
    case "site":
    case "link":
    case "segment":
      break;
    case "against":
    case "aimed":
    case "between":
    case "centre":
    case "held":
    case "meeting":
    case "mirror":
    case "place":
    case "station":
    case "string":
    case "surface":
    case "world":
    case "worn":
    default:
      return { kind: "ground" };
  }
  const subject: string = target.entity ?? context.subject;
  const region: AutoMovieHumanoidRegion | undefined =
    target.type === "site"
      ? (target.site as AutoMovieHumanoidRegion)
      : undefined;
  const bone: AutoMovieHumanoidBone =
    target.type === "link" || target.type === "segment"
      ? (target.link as AutoMovieHumanoidBone)
      : "hips";
  if (subject === context.subject) {
    if (target.type === "root") return { kind: "ground" };
    const part: IAutoMovieMotionHumanPreparedContact["part"] = bodyPart(
      region ?? ("" as AutoMovieHumanoidRegion),
      region === undefined
        ? bone
        : (context.body.surfaces.regions[region]?.bone ?? bone),
    );
    return (
      readEnteredSupport(context, part, region)?.support ?? { kind: "ground" }
    );
  }
  try {
    context.performer(subject);
    return region === undefined
      ? { kind: "person", subject, type: "bone", bone }
      : { kind: "person", subject, type: "region", region };
  } catch (error: unknown) {
    if (!isHumanMissing(error, "performer", subject)) throw error;
    return target.type === "site"
      ? { kind: "prop", subject, point: target.site }
      : { kind: "prop", subject };
  }
}
