import type { IAutoMovieMotionHumanBase as Base } from "@automovie/interface";

export function supportSite(
  effector: Base.ISupportEffector,
  crossing = false,
): string | undefined {
  switch (effector.type) {
    case "foot":
      if (effector.point === "instep") return undefined;
      return (effector.point ??
        "sole") +
        (effector.side === "left" ? "Left" : "Right");
    case "hand":
      if (effector.surface && effector.surface !== "palm") return undefined;
      if (crossing)
        return effector.side === "left" ? "palmBearingLeft" : "palmBearingRight";
      return effector.side === "left" ? "palmLeft" : "palmRight";
    case "knee":
      return effector.side === "left" ? "kneeLeft" : "kneeRight";
    case "back":
      return "back";
    case "chest":
      return "sternum";
    case "pelvis":
      return !effector.point || effector.point === "seat" ? "seat" : undefined;
    case "elbow":
    case "forearm":
    case "head":
    case "held":
    case "implied":
    case "region":
    case "shin":
    case "worn":
      return undefined;
  }
}
