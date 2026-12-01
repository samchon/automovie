import {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * Prepare a skin's bind. It carries each skinned particle's rest position into the frame of every bone it
 * is weighted to, at the bind: the offsets in skin order (particles, then their
 * weights), three coordinates each.
 *
 * This is the inverse bind of Jolt Physics' (MIT)
 * `SoftBodySharedSettings::InvBind`: Jolt stores each joint's inverse bind
 * matrix, and AutoMovie's bind is the skin actor's resolved bones at step 0, so
 * the bone-local offset q0^-1 (rest - t0) of every weight is fixed once per
 * solve. The bones are rigid frames, so a skinned position never scales.
 */
export function prepareSoftBodySkinOffsets(
  rest: ArrayLike<number>,
  skin: IAutoMovieSoftSkin,
): (bind: IAutoMovieResolvedBones) => number[] {
  const weights: IWeight[] = skin.particles.flatMap(
    (entry: IAutoMovieSoftSkin.IParticle): IWeight[] =>
      entry.weights.map((weight: IAutoMovieSoftSkin.IWeight): IWeight => ({
        bone: AutoMovieEngineBoneIndex[weight.bone],
        rest: {
          x: rest[entry.particle * 3],
          y: rest[entry.particle * 3 + 1],
          z: rest[entry.particle * 3 + 2],
        },
      })),
  );
  return (bind: IAutoMovieResolvedBones): number[] =>
    weights.flatMap((weight: IWeight): number[] => {
      const bone: IAutoMovieResolvedBone = bind[weight.bone]!;
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(bone.worldRotation),
        {
          x: weight.rest.x - bone.worldPosition.x,
          y: weight.rest.y - bone.worldPosition.y,
          z: weight.rest.z - bone.worldPosition.z,
        },
      );
      return [local.x, local.y, local.z];
    });
}

/*
 * One weight of a skinned particle: its bone's index and the particle's rest
 * position.
 */
interface IWeight {
  bone: number;
  rest: IAutoMovieVector3;
}
