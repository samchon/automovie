import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffector as Effector,
} from "@automovie/interface";

import { handSite } from "./handSite";

/** Map any declared anatomical contact effector to its rig site name without enumerating body parts. */
export function effectorSite(
  effector: Effector,
  side?: AutoMovieHumanSide,
): string | undefined {
  if (
    effector.type === "held" ||
    effector.type === "implied" ||
    effector.type === "worn"
  )
    return undefined;
  if (effector.type === "hand")
    return handSite(effector.side, effector.surface);
  const resolvedSide = "side" in effector ? effector.side : side;
  const suffix = resolvedSide === "left"
    ? "Left"
    : resolvedSide === "right"
      ? "Right"
      : "";
  if (effector.type === "foot") return `${effector.point ?? "sole"}${suffix}`;
  if ("point" in effector && effector.point !== undefined)
    return effector.point;
  return `${effector.type}${suffix}`;
}
