import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedAttachmentsBarrel } from "./IQuadrupedAttachmentsBarrel";
import type { QuadrupedAttachmentsParent } from "./QuadrupedAttachmentsParent";
import { connectQuadrupedAttachments } from "./connectQuadrupedAttachments";

/**
 * Ground terminal cylinders and connect provisional neutral roots to body
 * solids: the fore limbs to the trunk, the hind limbs to the hindquarters.
 *
 * This is an authored construction rule, not measured joint anatomy. In each
 * limb's fixed sagittal plane, translate its initial chain by the terminal
 * cylinder's exact sole clearance. The body landmarks stay unchanged. Take
 * the nearest point of the parent section only if that root lies outside;
 * solve the first two bars exactly, preserving all four lengths, the foot X/Z
 * and both distal directions. No whole-model root offset is introduced.
 */
export function conformQuadrupedAttachments(
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >,
  parents: Readonly<Record<QuadrupedAttachmentsParent, IQuadrupedAttachmentsBarrel>>,
  terminalRadius: number,
): Readonly<
  Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
> {
  return {
    leftFore: connectQuadrupedAttachments(
      limbs.leftFore,
      parents.trunk,
      true,
      terminalRadius,
    ),
    rightFore: connectQuadrupedAttachments(
      limbs.rightFore,
      parents.trunk,
      true,
      terminalRadius,
    ),
    leftHind: connectQuadrupedAttachments(
      limbs.leftHind,
      parents.hindquarters,
      false,
      terminalRadius,
    ),
    rightHind: connectQuadrupedAttachments(
      limbs.rightHind,
      parents.hindquarters,
      false,
      terminalRadius,
    ),
  };
}
