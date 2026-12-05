import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { lateralQuadrupedBarrel } from "../quadruped-anatomy/lateralQuadrupedBarrel";
import { normQuadrupedBarrel } from "../quadruped-anatomy/normQuadrupedBarrel";

import type { QuadrupedAttachmentsParent } from "./QuadrupedAttachmentsParent";
import type { IQuadrupedAttachmentsParent } from "./IQuadrupedAttachmentsParent";
import type { IQuadrupedAttachmentsAttachment } from "./IQuadrupedAttachmentsAttachment";
import { axisPointQuadrupedAttachments } from "./axisPointQuadrupedAttachments";
import { roundoffQuadrupedAttachments } from "./roundoffQuadrupedAttachments";

/**
 * Admit physical connections and snapshot their fixed parent-local points.
 */
export function readQuadrupedAttachments(
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  parents: Readonly<Record<QuadrupedAttachmentsParent, IQuadrupedAttachmentsParent>>,
): Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedAttachmentsAttachment>> {
  return {
    leftFore: binding("trunk", limbs.leftFore[0]!, parents.trunk),
    rightFore: binding("trunk", limbs.rightFore[0]!, parents.trunk),
    leftHind: binding(
      "hindquarters",
      limbs.leftHind[0]!,
      parents.hindquarters,
    ),
    rightHind: binding(
      "hindquarters",
      limbs.rightHind[0]!,
      parents.hindquarters,
    ),
  };
}

/**
 * Read-only physical membership and primitive-centre inverse rigid
 * conversion.
 */
function binding(
  parent: QuadrupedAttachmentsParent,
  point: IAutoMovieVector3 | undefined,
  solid: IQuadrupedAttachmentsParent,
): IQuadrupedAttachmentsAttachment {
  if (point === undefined)
    throw new RangeError(`Missing actual ${parent} limb attachment`);
  const nearest: IAutoMovieVector3 = axisPointQuadrupedAttachments(point, solid);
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
