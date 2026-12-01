import {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * Carry each skinned particle's rest position into the frame of every bone it
 * is weighted to, at the bind, writing the offsets in skin order (particles,
 * then their weights), three coordinates each.
 *
 * This is the inverse bind of Jolt Physics' (MIT)
 * `SoftBodySharedSettings::InvBind`: Jolt stores each joint's inverse bind
 * matrix, and AutoMovie's bind is the skin actor's resolved bones at step 0, so
 * the bone-local offset q0^-1 (rest - t0) of every weight is fixed once per
 * solve. The bones are rigid frames, so a skinned position never scales.
 */
export function softBodySkinOffsets(
  rest: ArrayLike<number>,
  skin: IAutoMovieSoftSkin,
  bind: IAutoMovieResolvedBones,
  offsets: Float64Array<ArrayBufferLike>,
): void {
  let at: number = 0;
  for (const entry of skin.particles)
    for (const weight of entry.weights) {
      const bone: IAutoMovieResolvedBone = bind[AutoMovieEngineBoneIndex[weight.bone]]!;
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(bone.worldRotation),
        {
          x: rest[entry.particle * 3] - bone.worldPosition.x,
          y: rest[entry.particle * 3 + 1] - bone.worldPosition.y,
          z: rest[entry.particle * 3 + 2] - bone.worldPosition.z,
        },
      );
      offsets[at++] = local.x;
      offsets[at++] = local.y;
      offsets[at++] = local.z;
    }
}
