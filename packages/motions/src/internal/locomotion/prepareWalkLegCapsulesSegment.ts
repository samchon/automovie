import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanCollidersPlaced } from "../collider-placement/prepareHumanCollidersPlaced";
import type { IPrepareWalkLegCapsulesBones as IBones } from "./IPrepareWalkLegCapsulesBones";
import type { IWalkLegCapsulesSegment } from "./IWalkLegCapsulesSegment";
import { prepareWalkLegCapsule as capsuleOf } from "./prepareWalkLegCapsule";

/**
 * One leg segment, its bone resolved once among the audit model's parts.
 */
export function prepareWalkLegCapsulesSegment(
  body: IAutoMovieMotionHumanBody,
  model: IAutoMovieMotionHumanAuditTangleModel.IModel,
  bones: IBones,
): IWalkLegCapsulesSegment {
  const last: number = model.parts.reduce(
    (
      found: number,
      part: IAutoMovieMotionHumanAuditTangleModel.IPart,
      i: number,
    ): number => (part.bone === bones.bone ? i : found),
    -1,
  );
  return {
    bone: bones.bone,
    index: bones.index,
    part: last < 0 ? undefined : last,
    capsule: last < 0 ? undefined : capsuleOf(body, model, bones, last),
    placed: prepareHumanCollidersPlaced(body, [bones.bone]),
  };
}
