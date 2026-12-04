import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAuditModelFrame } from "./IHumanAuditModelFrame";
import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";

/*
 * A body placed as the audit reads it.
 * Parameter body: The body.
 * Returns: The reader of the frame from its posed bones, another body's placed
 * segments it is read against, and the segments no human body carries it is read
 * against, a carrier's included.
 */
export function prepareHumanAuditModelFrame(
  body: IAutoMovieMotionHumanBody,
): (
  bones: IAutoMovieResolvedBones,
  others?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  externals?: readonly IAutoMovieMotionHumanColliders.IExternal[],
) => IHumanAuditModelFrame {
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;
  const place: ReturnType<typeof prepareHumanColliderPlacement> =
    prepareHumanColliderPlacement(body);
  return (
    bones: IAutoMovieResolvedBones,
    others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
    externals: readonly IAutoMovieMotionHumanColliders.IExternal[] = [],
  ): IHumanAuditModelFrame => {
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] = place(bones);
    return {
      model,
      placed,
      probes: placed.map(
        (
          segment: IAutoMovieMotionHumanColliders.IPlaced,
          i: number,
        ): IAutoMovieVector3[] =>
          model.parts[i]!.probes.map(
            (probe: IAutoMovieVector3): IAutoMovieVector3 =>
              AutoMovieEngineVector3.add(
                segment.pose.position,
                AutoMovieEngineQuaternion.rotateVector(
                  segment.pose.rotation,
                  probe,
                ),
              ),
          ),
      ),
      others,
      externals,
    };
  };
}
