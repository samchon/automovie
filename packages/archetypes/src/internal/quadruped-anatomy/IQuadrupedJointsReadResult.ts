import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedAttachmentsAttachment } from "../quadruped-equipment/IQuadrupedAttachmentsAttachment";

/** The result of `read`. */
export interface IQuadrupedJointsReadResult {
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >;
  neck: IAutoMovieVector3;
  attachments: Readonly<
    Record<
      AutoMovieArchetypeQuadrupedBody.Limb,
      IQuadrupedAttachmentsAttachment
    >
  >;
}
