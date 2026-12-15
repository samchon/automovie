import type { IAutoMovieVector3 } from "@automovie/interface";

import { attachQuadrupedHeadAttachmentArchetype } from "../../internal/quadruped-anatomy/attachQuadrupedHeadAttachmentArchetype";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/** Seats an appendage root inside the neutral quadruped head capsule. */
export namespace AutoMovieArchetypeQuadrupedHeadAttachment {
  /**
   * Seats the full root cross-section of an appendage inside the head.
   *
   * The poll and nose are the cap centres of the head capsule. The root centre
   * stays within a capsule with the same axis and radius reduced by the stem
   * radius. The whole root then fits at any orientation. The stem keeps its
   * producer-authored direction and length.
   *
   * @param head The neutral head capsule in animal-model metres.
   * @param hint Authored centre in the same frame.
   * @param stemRadius Radius enclosing the root cross-section, in metres. A
   *   rectangular root uses its half-diagonal.
   * @returns A new centre, unchanged in coordinates when already seated. An
   *   outside centre moves toward the closest point on the axis.
   * @throws {RangeError} For a degenerate head, invalid root radius or
   *   unrepresentable inset.
   * @throws {Error} If the closest-segment query cannot be represented.
   */
  export function attach(
    head: Pick<
      AutoMovieArchetypeQuadrupedBody.IRig,
      "poll" | "nose" | "headRadius"
    >,
    hint: IAutoMovieVector3,
    stemRadius: number,
  ): IAutoMovieVector3 {
    return attachQuadrupedHeadAttachmentArchetype(head, hint, stemRadius);
  }
}
