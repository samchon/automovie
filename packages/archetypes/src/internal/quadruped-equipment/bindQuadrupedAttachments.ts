import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { lateralQuadrupedBarrel } from "../quadruped-anatomy/lateralQuadrupedBarrel";
import { normQuadrupedBarrel } from "../quadruped-anatomy/normQuadrupedBarrel";
import type { IQuadrupedAttachmentsAttachment } from "./IQuadrupedAttachmentsAttachment";
import type { IQuadrupedAttachmentsParent } from "./IQuadrupedAttachmentsParent";
import type { QuadrupedAttachmentsParent } from "./QuadrupedAttachmentsParent";
import { axisPointQuadrupedAttachments } from "./axisPointQuadrupedAttachments";
import { roundoffQuadrupedAttachments } from "./roundoffQuadrupedAttachments";

/**
 * Admit one limb's attachment point inside its parent solid and snapshot it in
 * the parent's frame.
 * @param parent The parent's name.
 * @param point The limb's root, absent for a limb with no joints.
 * @param solid The parent's barrel and frame.
 * @returns The attachment, with a copy of the point and its parent-local
 * position.
 */
export function bindQuadrupedAttachments(
  parent: QuadrupedAttachmentsParent,
  point: IAutoMovieVector3 | undefined,
  solid: IQuadrupedAttachmentsParent,
): IQuadrupedAttachmentsAttachment {
  if (point === undefined)
    throw new RangeError(`Missing actual ${parent} limb attachment`);
  const nearest: IAutoMovieVector3 = axisPointQuadrupedAttachments(
    point,
    solid,
  );
  const scaled: number = normQuadrupedBarrel(
    solid.section,
    {
      x: point.x - nearest.x,
      y: point.y - nearest.y,
      z: point.z - nearest.z,
    },
    lateralQuadrupedBarrel(solid),
  );
  if (
    solid.section.halfWidth <= 0 ||
    solid.section.halfDepth <= 0 ||
    scaled >
      1 +
        roundoffQuadrupedAttachments(point, nearest, solid.section.halfDepth) /
          solid.section.halfWidth
  )
    throw new RangeError(
      `The actual ${parent} does not contain its limb attachment: scaled distance ${scaled}, half-width ${solid.section.halfWidth} m, half-depth ${solid.section.halfDepth} m`,
    );
  const parentLocal: IAutoMovieVector3 =
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(solid.frame.rotation),
      {
        x: point.x - solid.frame.translation.x,
        y: point.y - solid.frame.translation.y,
        z: point.z - solid.frame.translation.z,
      },
    );
  return { parent, point: { ...point }, parentLocal };
}
