import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";

/**
 * Nearest point on the finite axis; endpoint restriction defines a capsule,
 * not a moving-target correction. The lateral scaling leaves it unchanged,
 * since the axis lies across the lateral axis.
 */
export function axisPointQuadrupedAttachments(
  point: IAutoMovieVector3,
  solid: IQuadrupedAttachmentsBarrel,
): IAutoMovieVector3 {
  const dx: number = solid.to.x - solid.from.x;
  const dy: number = solid.to.y - solid.from.y;
  const dz: number = solid.to.z - solid.from.z;
  const span: number = Math.hypot(dx, dy, dz);
  if (span <= 0)
    throw new RangeError(
      "Attachment capsule axis and query must be nondegenerate",
    );
  const ux: number = dx / span;
  const uy: number = dy / span;
  const uz: number = dz / span;
  const projection: number =
    (point.x - solid.from.x) * ux +
    (point.y - solid.from.y) * uy +
    (point.z - solid.from.z) * uz;
  const along: number = Math.max(0, Math.min(span, projection));
  return {
    x: solid.from.x + along * ux,
    y: solid.from.y + along * uy,
    z: solid.from.z + along * uz,
  };
}
