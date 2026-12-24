import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

// A world point wrapped in a zero-offset patch has no dependency on a
// performer. Only its centre is needed for a horizontal reaction.
export function fixedResponsePoint(
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieVector3 | undefined {
  if (target.type === "world") return target.transform.position;
  if (target.type !== "surfacePatch" || target.placement.type !== "offset" ||
      target.placement.up !== 0 || target.placement.out !== 0) return;
  const { of } = target;
  return "kind" in of && of.kind === "point" && of.frame === "world"
    ? of.at
    : undefined;
}
