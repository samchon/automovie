import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  prepareHumanCarriedGripGapsGap,
} from "../../prepareHumanCarriedGripGapsGap";
import type {
  IHumanCarriedCouplingFitRead,
} from "../IHumanCarriedCouplingFitRead";
import type { Gap } from "./Gap";

/**
 * Prepare one hand's gap past its arm at the borne region it grips.
 */
export function prepareHand(
  reach: ReturnType<typeof prepareHumanCarriedGripGapsGap>,
  surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion],
  fingers: IAutoMovieVector3 | undefined,
): Gap {
  const index: number = AutoMovieCoreBoneIndex[surface.bone];
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
    surface,
  );
  return ({ fit, mine, theirs }: IHumanCarriedCouplingFitRead): number => {
    const bone: IAutoMovieResolvedBone = mine[index]!;
    const local: IAutoMovieMotionHumanCarriedCouplingPose.IHold = place(bone);
    return reach(theirs, {
      point: fit.place(local.point),
      normal: AutoMovieCoreQuaternion.rotateVector(fit.turn, local.normal),
      ...(fingers === undefined
        ? {}
        : {
            forward: AutoMovieCoreQuaternion.rotateVector(
              fit.turn,
              AutoMovieCoreQuaternion.rotateVector(
                bone.worldRotation,
                fingers,
              ),
            ),
          }),
    });
  };
}
