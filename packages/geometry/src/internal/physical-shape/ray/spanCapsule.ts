import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import { spanSphere } from "./spanSphere";

/**
 * Intersect a line with a capsule about the Y axis of its own frame.
 *
 * The capsule is the union of two balls and the cylinder between them. It is
 * convex, so its span runs from the first entry to the last exit of the three.
 */
export function spanCapsule(
  from: IAutoMovieVector3,
  along: IAutoMovieVector3,
  radius: number,
  halfLength: number,
): IPhysicalShapeRaySpan | undefined {
  let span: IPhysicalShapeRaySpan | undefined;
  for (const piece of [
    spanSphere(from, along, { x: 0, y: halfLength, z: 0 }, radius),
    spanSphere(from, along, { x: 0, y: -halfLength, z: 0 }, radius),
    side(),
  ])
    if (piece !== undefined)
      span =
        span === undefined
          ? piece
          : {
              ...(piece.enter < span.enter ? piece : span),
              leave: Math.max(piece.leave, span.leave),
            };
  return span;

  /** The span in the cylinder, when the line enters it through its side. */
  function side(): IPhysicalShapeRaySpan | undefined {
    const share: number = hypotBinary64(along.x, along.z);
    if (share === 0) return undefined;
    // The cylinder's cross-section is a disk, met by the line's shadow.
    const disk: IPhysicalShapeRaySpan | undefined = spanSphere(
      { x: from.x, y: 0, z: from.z },
      { x: along.x / share, y: 0, z: along.z / share },
      { x: 0, y: 0, z: 0 },
      radius,
    );
    if (disk === undefined) return undefined;
    const enter: number = disk.enter / share;
    const leave: number = disk.leave / share;
    const first: number = from.y + along.y * enter;
    const last: number = from.y + along.y * leave;
    // Where the line crosses an end disk, the ball there reaches farther.
    const held: boolean = Math.abs(first) <= halfLength;
    return held
      ? {
          enter,
          leave: Math.abs(last) <= halfLength ? leave : enter,
          normal: disk.normal,
        }
      : Math.abs(last) <= halfLength
        ? { enter: leave, leave, normal: disk.normal }
        : undefined;
  }
}
