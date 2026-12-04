import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHeldSupportMaterial } from "./IHeldSupportMaterial";
import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";

/*
 * The actual palm and phalanx colliders in their posed world frames.
 */
export function readHeldSupportHandMaterial(
  body: IAutoMovieMotionHumanBody,
  bones: IAutoMovieResolvedBones,
  hand: AutoMovieHumanoidBone,
): IHeldSupportMaterial[] {
  return prepareHumanColliderPlacement(body)(bones)
    .filter(
      (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
        AutoMovieMotionHumanAuditTangleModel.group(segment.bone) === hand,
    )
    .flatMap((segment: IAutoMovieMotionHumanColliders.IPlaced): IHeldSupportMaterial[] =>
      segment.shapes.map(
        (shape: IAutoMoviePhysicalShape): IHeldSupportMaterial => ({
          shape,
          pose: segment.pose,
        }),
      ),
    );
}
