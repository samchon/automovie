import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { composePlaces } from "./composePlaces";

/**
 * A frame that one link or the world carries, as fixed to it, or `null` for any other.
 *
 * An offset from such a frame is one too, unless a drawn deviation belongs to it. It keeps
 * the site that it is measured from.
 */
export function anchorFrame(
  frame: IAutoMovieResolvedFrame,
): IAutoMovieResolvedFrameFixed | null {
  if (frame.type === "fixed") return frame;
  if (
    frame.type === "loose" ||
    frame.rule.type !== "offset" ||
    frame.rule.scatter
  )
    return null;
  const base: IAutoMovieResolvedFrameFixed | null = anchorFrame(frame.of[0]!);
  if (!base) return null;
  const { by, shift } = frame.rule;
  const inner: IAutoMovieRigidTransform = {
    position: AutoMovieGeometryVector3.add(by.position, {
      x: shift?.x ?? 0,
      y: shift?.y ?? 0,
      z: shift?.z ?? 0,
    }),
    rotation: by.rotation,
  };
  return { ...base, transform: composePlaces(base.transform, inner) };
}
