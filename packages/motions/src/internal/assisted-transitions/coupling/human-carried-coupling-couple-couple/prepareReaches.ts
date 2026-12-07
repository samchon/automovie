import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  IHumanCarriedCouplingFitRead,
} from "../../placement/IHumanCarriedCouplingFitRead";
import {
  prepareHumanCarriedGripGapsGap,
} from "../../prepareHumanCarriedGripGapsGap";
import type {
  IHumanCarriedCouplingCoupleSecond,
} from "../IHumanCarriedCouplingCoupleSecond";
import type { Bones } from "./Bones";
import type { HeldRegion } from "./HeldRegion";

/**
 * Whether a second helper's grip reaches: every held region lies within its
 * arm where it stands still, the borne body shifted to it.
 */
export function prepareReaches(
  helper: IHumanCarriedCouplingCoupleSecond,
  borne: IAutoMovieMotionHumanBody,
  { fit, mine }: Pick<IHumanCarriedCouplingFitRead, "fit" | "mine">,
  still: Bones,
  shift: IAutoMovieVector3,
): (
  grip: readonly [
    AutoMovieHumanoidRegion | null,
    AutoMovieHumanoidRegion | null,
  ],
) => boolean {
  function prepareHand(
    hand: AutoMovieHumanSide,
    hold: IAutoMovieMotionHumanCarried.IRow["holds"][number],
    regions: readonly (HeldRegion | undefined)[],
  ): (region: HeldRegion) => boolean {
    if (
      hold === null ||
      regions.every((region) => region === null || region === undefined)
    )
      return (): boolean => true;
    const gap: ReturnType<typeof prepareHumanCarriedGripGapsGap> =
      prepareHumanCarriedGripGapsGap(helper.body, hand, hold?.shape);
    const fingers: IAutoMovieVector3 | undefined = hold?.fingers;
    return (region: HeldRegion): boolean => {
      if (region === null) return true;
      const surface: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
        borne.surfaces.regions[region];
      const bone: IAutoMovieResolvedBone =
        mine[AutoMovieEngineBoneIndex[surface.bone]]!;
      const place: IAutoMovieMotionHumanCarriedCouplingPose.IHold =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
          surface,
        )(bone);
      return (
        gap(still, {
          point: AutoMovieEngineVector3.subtract(fit.place(place.point), shift),
          normal: AutoMovieEngineQuaternion.rotateVector(
            fit.turn,
            place.normal,
          ),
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
        }) <= 0
      );
    };
  }
  const left: (region: HeldRegion) => boolean = prepareHand(
    "left",
    helper.keyed.row.holds[0],
    helper.keyed.grips.map((grip) => grip[0]),
  );
  const right: (region: HeldRegion) => boolean = prepareHand(
    "right",
    helper.keyed.row.holds[1],
    helper.keyed.grips.map((grip) => grip[1]),
  );
  return (
    grip: readonly [
      AutoMovieHumanoidRegion | null,
      AutoMovieHumanoidRegion | null,
    ],
  ): boolean => left(grip[0] ?? null) && right(grip[1] ?? null);
}
