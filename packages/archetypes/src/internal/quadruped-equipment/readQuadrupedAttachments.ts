import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedAttachmentsAttachment } from "./IQuadrupedAttachmentsAttachment";
import type { IQuadrupedAttachmentsParent } from "./IQuadrupedAttachmentsParent";
import type { QuadrupedAttachmentsParent } from "./QuadrupedAttachmentsParent";
import { bindQuadrupedAttachments } from "./bindQuadrupedAttachments";

/**
 * Admit physical connections and snapshot their fixed parent-local points:
 * the fore limbs' roots on the trunk, the hind limbs' on the hindquarters.
 */
export function readQuadrupedAttachments(
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  parents: Readonly<Record<QuadrupedAttachmentsParent, IQuadrupedAttachmentsParent>>,
): Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedAttachmentsAttachment>> {
  return {
    leftFore: bindQuadrupedAttachments(
      "trunk",
      limbs.leftFore[0],
      parents.trunk,
    ),
    rightFore: bindQuadrupedAttachments(
      "trunk",
      limbs.rightFore[0],
      parents.trunk,
    ),
    leftHind: bindQuadrupedAttachments(
      "hindquarters",
      limbs.leftHind[0],
      parents.hindquarters,
    ),
    rightHind: bindQuadrupedAttachments(
      "hindquarters",
      limbs.rightHind[0],
      parents.hindquarters,
    ),
  };
}
