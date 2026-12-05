import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHeldSupportMaterial } from "./IHeldSupportMaterial";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { group as autoMovieMotionHumanAuditTangleModelGroup } from "../body-kinematics/auto-movie-motion-human-audit-tangle-model/group";

/**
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
        autoMovieMotionHumanAuditTangleModelGroup(segment.bone) === hand,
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
