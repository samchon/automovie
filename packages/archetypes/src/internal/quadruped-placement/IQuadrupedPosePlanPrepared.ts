import type { IAutoMovieTransform } from "@automovie/interface";

import type { IQuadrupedPosePlanSample } from "./IQuadrupedPosePlanSample";
import type { IQuadrupedPosePlanState } from "./IQuadrupedPosePlanState";
import type { QuadrupedPosePlanGoals } from "./QuadrupedPosePlanGoals";
import type { QuadrupedPosePlanLimbs } from "./QuadrupedPosePlanLimbs";

/**
 * A source snapshot, admitted rig and reusable generic FK reader.
 */
export interface IQuadrupedPosePlanPrepared<
  Id extends string,
  Dimension extends string,
> {
  /**
   * Preview current parent frames before limb IK; omitted inputs are neutral.
   */
  read(
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlanGoals,
  ): IQuadrupedPosePlanState;

  /**
   * Measure exact lowest Y of all current parts except the sixteen limb bars.
   * @param frames Complete current FK state from this prepared source.
   * @returns Current world Y in metres, including tack, identifying
   * accessories and recomputed spans.
   * @throws {RangeError} For incomplete/non-rigid frames or unsupported
   * solids; span-owner refusals propagate.
   */
  bodyFloor(frames: readonly (IAutoMovieTransform | undefined)[]): number;

  /**
   * Lower complete solved world chains and emit the model and contacts.
   */
  sample(
    limbs: QuadrupedPosePlanLimbs,
    root?: IAutoMovieTransform,
    axial?: QuadrupedPosePlanGoals,
  ): IQuadrupedPosePlanSample<Id, Dimension>;
}
