import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanCarriedCouplingPoseStood } from "./humanCarriedCouplingPoseStood";
import type { IHumanCarriedCouplingLoadStanding } from "./IHumanCarriedCouplingLoadStanding";
import type { HumanCarriedCouplingLoadBones } from "./HumanCarriedCouplingLoadBones";

/*
 * The bearer standing still with its share of the coupled load, read once for
 * the lean and the capacity.
 */
export function humanCarriedCouplingLoadStanding(
  bearer: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: string,
  key?: HumanCarriedCouplingLoadBones,
  massCentre?: IAutoMovieVector3,
): IHumanCarriedCouplingLoadStanding {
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
      : coupling.centre);
  const frame: IAutoMovieMotionCoupling.IBearerFrame | undefined =
    role === coupling.bearer ? undefined : coupling.bearers?.[role];
  const centre: IAutoMovieVector3 =
    frame === undefined
      ? pressed
      : AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(frame.rotation),
          AutoMovieEngineVector3.subtract(pressed, frame.position),
        );
  const model: IAutoMovieResolveCenterOfMass.IModel = bearer.massModel;

  // The first bearer stands in the stance the key pose was placed on; a
  // further one stands upright. Both are read on the same fitted stance
  // `HumanCarriedCouplingCouple.couple` stated the coupling's frames on, so the
  // anchor, the centre and the feet are one posture's.
  const bones: HumanCarriedCouplingLoadBones =
    key ??
    humanCarriedCouplingPoseStood(
      bearer,
      frame === undefined ? coupling.key.stance : { incline: 0, depth: 0 },
    );
  const anchor: IAutoMovieResolvedBone =
    bones[AutoMovieEngineBoneIndex[frame?.anchor ?? coupling.anchor]]!;
  return {
    mass: model.mass,
    own: AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPlace(
      model,
      bones,
    ),
    load: coupling.mass * share,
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
}
