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
  const offsets: IAutoMovieRigidTransform[] = [];
  let current: IAutoMovieResolvedFrame = frame;
  while (current.type !== "fixed") {
    if (
      current.type === "loose" ||
      current.rule.type !== "offset" ||
      current.rule.scatter
    )
      return null;
    const { by, shift } = current.rule;
    offsets.push({
      position: AutoMovieGeometryVector3.add(by.position, {
        x: shift?.x ?? 0,
        y: shift?.y ?? 0,
        z: shift?.z ?? 0,
      }),
      rotation: by.rotation,
    });
    current = current.of[0]!;
  }
  if (offsets.length === 0) return current;
  let transform: IAutoMovieRigidTransform = current.transform;
  for (let i = offsets.length - 1; i >= 0; --i)
    transform = composePlaces(transform, offsets[i]!);
  return { ...current, transform };
}
