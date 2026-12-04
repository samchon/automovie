import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import * as QuadrupedAttachments from "../../quadruped-equipment/QuadrupedAttachments";

/** The result of `read`. */
export interface IReadResult {
  limbs: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
  >;
  neck: IAutoMovieVector3;
  attachments: Readonly<
    Record<
      AutoMovieArchetypeQuadrupedBody.Limb,
      QuadrupedAttachments.IAttachment
    >
  >;
}
