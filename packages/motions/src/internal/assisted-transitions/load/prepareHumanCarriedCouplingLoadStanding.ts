import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanCarriedCouplingLoadBones } from "./HumanCarriedCouplingLoadBones";
import type { IHumanCarriedCouplingLoadStanding } from "./IHumanCarriedCouplingLoadStanding";

/**
 * The bearer standing still with its share of the coupled load, read once for
 * the lean and the capacity: the stance it is read in, and the reader from its
 * bones there. The load presses at the mass centre given, or else at the
 * contacts' own.
 */
export function prepareHumanCarriedCouplingLoadStanding(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: string,
  massCentre?: IAutoMovieVector3,
): {
  stance: IAutoMovieMotionHumanCarriedCouplingPose.IStoodBent;
  at: (
    bones: HumanCarriedCouplingLoadBones,
  ) => IHumanCarriedCouplingLoadStanding;
} {
  // This bearer's share of the borne weight, and where it presses: each
  // contact's share at the contact (the reactions the bearer bears), which
  // is the borne centre only where the contacts' line passes under it.
  const own: IAutoMovieMotionCoupling.IContact[] = coupling.contacts.filter(
    (c: IAutoMovieMotionCoupling.IContact): boolean => c.on.role === role,
  );
  const share: number = own.reduce(
    (s: number, c: IAutoMovieMotionCoupling.IContact): number => s + c.load,
    0,
  );
  const pressed: IAutoMovieVector3 =
    massCentre ??
    (share > 0 &&
    own.every(
      (c: IAutoMovieMotionCoupling.IContact): boolean =>
        c.load === 0 || c.at !== undefined,
    )
      ? AutoMovieCoreVector3.scale(
          own.reduce(
            (
              s: IAutoMovieVector3,
              c: IAutoMovieMotionCoupling.IContact,
            ): IAutoMovieVector3 =>
              c.load === 0
                ? s
                : AutoMovieCoreVector3.add(
                    s,
                    AutoMovieCoreVector3.scale(c.at!, c.load),
                  ),
            { x: 0, y: 0, z: 0 },
          ),
          1 / share,
        )
      : coupling.centre);
  const frame: IAutoMovieMotionCoupling.IBearerFrame | undefined =
    role === coupling.bearer ? undefined : coupling.bearers?.[role];
  const centre: IAutoMovieVector3 =
    frame === undefined
      ? pressed
      : AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(frame.rotation),
          AutoMovieCoreVector3.subtract(pressed, frame.position),
        );
  const index: number =
    AutoMovieCoreBoneIndex[frame?.anchor ?? coupling.anchor];
  const model: IAutoMovieResolveCenterOfMass.IModel = bearer.massModel;
  const load: number = coupling.mass * share;
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace
  > = AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  return {
    // The first bearer stands in the stance the key pose was placed on; a
    // further one stands upright. Both are read on the same fitted stance
    // `HumanCarriedCouplingCouple.couple` stated the coupling's frames on, so
    // the anchor, the centre and the feet are one posture's.
    stance:
      frame === undefined ? coupling.key.stance : { incline: 0, depth: 0 },
    at: (
      bones: HumanCarriedCouplingLoadBones,
    ): IHumanCarriedCouplingLoadStanding => {
      const anchor: IAutoMovieResolvedBone = bones[index]!;
      return {
        mass: model.mass,
        own: place(bones),
        load,
        borne: AutoMovieCoreVector3.add(
          anchor.worldPosition,
          AutoMovieCoreQuaternion.rotateVector(anchor.worldRotation, centre),
        ),
        get pivot(): IAutoMovieVector3 {
          return AutoMovieCoreVector3.scale(
            AutoMovieCoreVector3.add(
              bones[AutoMovieCoreBoneIndex.leftFoot]!.worldPosition,
              bones[AutoMovieCoreBoneIndex.rightFoot]!.worldPosition,
            ),
            0.5,
          );
        },
      };
    },
  };
}
