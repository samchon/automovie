import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { BODY_LIMBS } from "../body-solve/BODY_LIMBS";
import type { ILimbHold } from "./ILimbHold";
import type { ISelfHold } from "./ISelfHold";
import type { IStanceLive } from "./IStanceLive";
import { selfPlace } from "./selfPlace";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Hold a hand or a foot on the body it belongs to, along with the bone it rests on.
 *
 * Where only the skins face each other, the part turns the shortest way from the
 * posture until they do.
 */
export function holdSelf(self: ISelfHold): ILimbHold {
  const { limb, start, end, socket, faces, contact } = self;
  function at(live: IStanceLive): IAutoMovieRigidTransform {
    const { position, rotation }: IAutoMovieRigidTransform = selfPlace(self, live);
    let turned: IAutoMovieQuaternion = Q.multiply(rotation, { x: 0, y: 0, z: 1, w: 0 });
    if (faces !== "place") {
      const posed: IAutoMovieQuaternion = Q.multiply(
        Q.multiply(live.root.rotation, live.bones[Index[BODY_LIMBS[limb][2]]]!.worldRotation), socket.rotation);
      turned = faces === "none" ? posed
        : Q.multiply(Math3.rotationBetween(Q.rotateVector(posed, UP), Q.rotateVector(turned, UP)), posed);
    }
    return Rigid.prepareParent(socket)({ position, rotation: turned });
  }
  return { start, end, turned: faces !== "none", contact: contact && socket.position, at };
}
