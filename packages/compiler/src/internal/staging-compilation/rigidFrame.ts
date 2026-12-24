import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
} from "@automovie/interface";

/**
 * A frame that one link or the world carries, as fixed to it, or `null` for any other.
 *
 * An offset from such a frame is one too, unless a drawn deviation belongs to it.
 */
export function rigidFrame(
  frame: IAutoMovieResolvedFrame,
): IAutoMovieResolvedFrameFixed | null {
  if (frame.type === "fixed") return frame;
  if (
    frame.type === "loose" ||
    frame.rule.type !== "offset" ||
    frame.rule.scatter !== undefined
  )
    return null;
  const base: IAutoMovieResolvedFrameFixed | null = rigidFrame(frame.of[0]!);
  if (base === null) return null;
  const { by, shift } = frame.rule;
  return {
    ...base,
    transform: AutoMovieGeometryRigidTransform.prepareCompose(base.transform)({
      position: AutoMovieGeometryVector3.add(by.position, {
        x: shift?.x ?? 0,
        y: shift?.y ?? 0,
        z: shift?.z ?? 0,
      }),
      rotation: by.rotation,
    }),
  };
}
