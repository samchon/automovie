import type { IAutoMovieMotionHumanBase as Base } from "@automovie/interface";

export function supportSite(effector: Base.ISupportEffector): string | undefined {
  switch (effector.type) {
    case "foot":
      if (effector.point === "instep") return undefined;
      return (effector.point ?? "sole") + (effector.side === "left" ? "Left" : "Right");
    case "hand":
      if (effector.surface && effector.surface !== "palm") return undefined;
      return effector.side === "left" ? "palmLeft" : "palmRight";
    case "back": return "back";
    case "chest": return "sternum";
    case "pelvis": return !effector.point || effector.point === "seat" ? "seat" : undefined;
  }
}
