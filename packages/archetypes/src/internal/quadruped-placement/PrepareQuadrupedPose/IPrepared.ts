import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import type * as QuadrupedPosePlan from "../QuadrupedPosePlan";

import type { IPosition } from "./IPosition";

/**
 * The internal ride reader adds achieved geometry to ordinary public
 * preparation.
 */
export interface IPrepared<
  Id extends string,
  Dimension extends string,
> extends QuadrupedPosePlan.IPrepared<Id, Dimension> {
  /*
   * Admit exact achieved geometry for independent emission by its owning
   * operation.
   */
  position(
    limbs: Readonly<
      Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        readonly IAutoMovieVector3[]
      >
    >,
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlan.Goals,
  ): IPosition<Id, Dimension>;
}
