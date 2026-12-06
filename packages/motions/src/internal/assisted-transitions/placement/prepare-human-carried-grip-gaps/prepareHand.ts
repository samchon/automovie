import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanoidRegion,
  IAutoMovieVector3,
  IAutoMovieResolvedBone,
  IAutoMovieMotionHumanCarriedCouplingPose,
} from "@automovie/interface";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  prepareHumanCarriedGripGapsGap,
} from "../../prepareHumanCarriedGripGapsGap";
import type { Gap } from "./Gap";
import type {
  IHumanCarriedCouplingFitRead,
} from "../IHumanCarriedCouplingFitRead";

/**
 * Prepare one hand's gap past its arm at the borne region it grips.
 */
export function prepareHand(
  reach: ReturnType<typeof prepareHumanCarriedGripGapsGap>,
  surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion],
  fingers: IAutoMovieVector3 | undefined,
): Gap {
  const index: number = AutoMovieEngineBoneIndex[surface.bone];
  const place: ReturnType<
    typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    surface,
  );
  return ({ fit, mine, theirs }: IHumanCarriedCouplingFitRead): number => {
    const bone: IAutoMovieResolvedBone = mine[index]!;
    const local: IAutoMovieMotionHumanCarriedCouplingPose.IHold = place(bone);
    return reach(theirs, {
      point: fit.place(local.point),
      normal: AutoMovieEngineQuaternion.rotateVector(fit.turn, local.normal),
      ...(fingers === undefined
        ? {}
        : {
            forward: AutoMovieEngineQuaternion.rotateVector(
              fit.turn,
              AutoMovieEngineQuaternion.rotateVector(
                bone.worldRotation,
                fingers,
              ),
            ),
          }),
    });
  };
}
