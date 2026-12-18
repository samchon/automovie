import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanKeyedSupportContact } from "../../locomotion/IHumanKeyedSupportContact";
import { faceSupportContact } from "./faceSupportContact";

/**
 * Settle where a part lands from the posture that decides it.
 *
 * The part's place in the contact frame is kept along the axes the posture was
 * free to choose and lies on the target along the others. It then stays at that
 * place on the target, which carries it if it moves.
 *
 * @param contact The contact with its place unsettled.
 * @param bones The body in the deciding posture.
 * @param yaw The heading the part slides along, degrees.
 */
export function placeSupportContact(
  contact: IHumanKeyedSupportContact,
  bones: IAutoMovieResolvedBones,
  yaw: number,
): IAutoMovieResult<IHumanKeyedSupportContact, IAutoMovieMotionError, null> {
  const { unplaced, ...settled }: IHumanKeyedSupportContact = contact;
  if (unplaced === undefined) return { success: true, value: contact };
  const target: ReturnType<IHumanKeyedSupportContact["at"]> = contact.at(
    unplaced.decided,
  );
  if (!target.success) return target;
  const faced: IAutoMovieRigidTransform = faceSupportContact(
    contact,
    target.value,
    yaw,
  );
  const bone: IAutoMovieResolvedBone =
    bones[AutoMovieCoreBoneIndex[contact.frame.bone]]!;
  const at: IAutoMovieVector3 = AutoMovieCoreRigidTransform.prepareLocalPoint(
    faced,
  )(
    AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(
        bone.worldRotation,
        contact.frame.point,
      ),
    ),
  );
  const offset: IAutoMovieRigidTransform =
    AutoMovieCoreRigidTransform.prepareRelative(target.value)({
      position: AutoMovieCoreVector3.add(
        faced.position,
        AutoMovieCoreQuaternion.rotateVector(faced.rotation, {
          x: unplaced.free.includes("x") ? at.x : 0,
          y: 0,
          z: unplaced.free.includes("z") ? at.z : 0,
        }),
      ),
      rotation: target.value.rotation,
    });
  function place(frame: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
    return AutoMovieCoreRigidTransform.prepareCompose(frame)(offset);
  }
  const fixed: IAutoMovieRigidTransform | undefined =
    contact.fixed === undefined ? undefined : place(contact.fixed);
  return {
    ...target,
    value: {
      ...settled,
      fixed,
      at: (t: number): ReturnType<IHumanKeyedSupportContact["at"]> => {
        if (fixed !== undefined) return { success: true, value: fixed };
        const frame: ReturnType<IHumanKeyedSupportContact["at"]> =
          contact.at(t);
        return frame.success ? { ...frame, value: place(frame.value) } : frame;
      },
    },
  };
}
