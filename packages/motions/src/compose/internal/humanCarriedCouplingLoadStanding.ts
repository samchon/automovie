import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieQuaternion,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanCarriedCouplingLoadStanding } from "./IHumanCarriedCouplingLoadStanding";
import type { HumanCarriedCouplingLoadBones } from "./HumanCarriedCouplingLoadBones";

/*
 * The bearer standing still with its share of the coupled load, read once for
 * the lean and the capacity: the stance it is read in, and the reader from its
 * bones there and, where it is not the contacts' own, the pressing centre.
 */
export function prepareHumanCarriedCouplingLoadStanding(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: string,
): {
  stance: IAutoMovieMotionHumanCarriedCouplingPose.IStoodBent;
  at: (
    bones: HumanCarriedCouplingLoadBones,
    massCentre?: IAutoMovieVector3,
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
    share > 0 &&
    own.every(
      (c: IAutoMovieMotionCoupling.IContact): boolean =>
        c.load === 0 || c.at !== undefined,
    )
      ? AutoMovieEngineVector3.scale(
          own.reduce(
            (
              s: IAutoMovieVector3,
              c: IAutoMovieMotionCoupling.IContact,
            ): IAutoMovieVector3 =>
              c.load === 0
                ? s
                : AutoMovieEngineVector3.add(
                    s,
                    AutoMovieEngineVector3.scale(c.at!, c.load),
                  ),
            { x: 0, y: 0, z: 0 },
          ),
          1 / share,
        )
      : coupling.centre;
  const frame: IAutoMovieMotionCoupling.IBearerFrame | undefined =
    role === coupling.bearer ? undefined : coupling.bearers?.[role];
  const turn: IAutoMovieQuaternion | undefined =
    frame === undefined
      ? undefined
      : AutoMovieEngineQuaternion.inverse(frame.rotation);
  const index: number =
    AutoMovieEngineBoneIndex[frame?.anchor ?? coupling.anchor];
  const model: IAutoMovieResolveCenterOfMass.IModel = bearer.massModel;
  const load: number = coupling.mass * share;
  return {
    // The first bearer stands in the stance the key pose was placed on; a
    // further one stands upright. Both are read on the same fitted stance
    // `HumanCarriedCouplingCouple.couple` stated the coupling's frames on, so
    // the anchor, the centre and the feet are one posture's.
    stance:
      frame === undefined ? coupling.key.stance : { incline: 0, depth: 0 },
    at: (
      bones: HumanCarriedCouplingLoadBones,
      massCentre: IAutoMovieVector3 = pressed,
    ): IHumanCarriedCouplingLoadStanding => {
      const centre: IAutoMovieVector3 =
        frame === undefined || turn === undefined
          ? massCentre
          : AutoMovieEngineQuaternion.rotateVector(
              turn,
              AutoMovieEngineVector3.subtract(massCentre, frame.position),
            );
      const anchor: IAutoMovieResolvedBone = bones[index]!;
      return {
        mass: model.mass,
        own: AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
          model,
          bones,
        ),
        load,
        borne: AutoMovieEngineVector3.add(
          anchor.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(anchor.worldRotation, centre),
        ),
        get pivot(): IAutoMovieVector3 {
          return AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition,
              bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition,
            ),
            0.5,
          );
        },
      };
    },
  };
}
