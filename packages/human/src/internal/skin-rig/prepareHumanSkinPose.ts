import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsJointRotation,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieHumanoidRestFrame } from "../../rom/AutoMovieHumanoidRestFrame";

/**
 * Prepare to stand a prepared skin exactly where the performance stands.
 *
 * The performance turns the humanoid, where a bone that a pose leaves out rests
 * straight. The skin keeps such a bone in the posture it was bound in, and its
 * joint axes are square where the bound posture tilts them. So every bone is
 * resolved on the humanoid, carried to the skin as it rides there at the skin's
 * neutral angles, and read in the skin's own axes. Joints that the performance
 * does not turn on the humanoid, the root and the face, keep their angles.
 *
 * @param humanoid The skeleton that the performance turns.
 * @param skin The prepared skin of the same person.
 * @returns The joints of a performance's pose, for the skin.
 */
export function prepareHumanSkinPose(
  humanoid: IAutoMovieSkeleton,
  skin: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "jointAxes" | "restFrames">,
): (joints: readonly IAutoMovieJointPose[]) => IAutoMovieJointPose[] {
  const resolve = AutoMovieGeometryKinematicsOperations.prepareResolvePose(
    humanoid,
    AutoMovieGeometryHumanoidJointAxes,
    AutoMovieHumanoidRestFrame,
  );
  /** World turns of the humanoid, in the skin's frame. */
  function turnsOf(
    joints: IAutoMovieJointPose[],
  ): Map<AutoMovieHumanoidBone, IAutoMovieQuaternion> {
    return new Map(resolve({ skeleton: humanoid.id, root: null, joints }).map(
      (
        { bone, worldRotation },
      ): [AutoMovieHumanoidBone, IAutoMovieQuaternion] =>
        [bone, Q.multiply(FACING, worldRotation)]));
  }

  const known: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    humanoid.bones.map(({ bone }) => bone),
  );
  const carried: IAutoMovieBone[] = skin.skeleton.bones.filter((
    { bone, parent },
  ): boolean =>
    parent !== null && known.has(bone) && known.has(parent) && !FACE.has(bone));
  const names: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    carried.map(({ bone }) => bone),
  );
  const bound: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieQuaternion> = turnsOf(
    carried.map(({ bone }): IAutoMovieJointPose => {
      const frame = skin.restFrames[bone];
      return {
        bone,
        flexion: frame?.flexion?.neutral ?? 0,
        abduction: frame?.abduction?.neutral ?? 0,
        twist: frame?.twist?.neutral ?? 0,
      };
    }),
  );
  const rests: Map<AutoMovieHumanoidBone, IAutoMovieQuaternion> = new Map();
  for (const { bone, parent, rest } of skin.skeleton.bones)
    rests.set(bone, parent === null ? rest.rotation : Q.multiply(rests.get(parent)!, rest.rotation));
  /** How each bone of the skin rides its bone of the humanoid. */
  const rides: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieQuaternion> = new Map(
    [...bound].map((
      [bone, turn],
    ): [AutoMovieHumanoidBone, IAutoMovieQuaternion] =>
      [bone, Q.multiply(Q.inverse(turn), rests.get(bone)!)]));
  const readers: ((turn: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles)[] = carried.map(
    ({ bone }) =>
      AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
        skin.jointAxes[bone] ?? AutoMovieGeometryDefaultJointAxes,
        skin.restFrames[bone],
      ),
  );

  return (joints) => {
    const turns: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieQuaternion> =
      turnsOf(joints.filter(({ bone }): boolean => names.has(bone)));
    function placeOf(bone: AutoMovieHumanoidBone): IAutoMovieQuaternion {
      return Q.multiply(turns.get(bone)!, rides.get(bone)!);
    }
    return [
      ...joints.filter(({ bone }): boolean => !names.has(bone)),
      ...carried.map(({ bone, parent, rest }, i): IAutoMovieJointPose => ({
        bone,
        ...readers[i]!(Q.multiply(
          Q.inverse(Q.multiply(placeOf(parent!), rest.rotation)), placeOf(bone),
        )),
      })),
    ];
  };
}

/** The humanoid faces +Z where the skin faces +X. */
const FACING: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: 0,
  w: Math.SQRT1_2,
};

const FACE: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "jaw",
  "leftEye",
  "rightEye",
]);
