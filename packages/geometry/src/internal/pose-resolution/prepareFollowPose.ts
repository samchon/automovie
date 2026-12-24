import { AutoMovieGeometryQuaternion as Q } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointFollow,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { prepareClampJointToSkeleton } from "../joint-rom/prepareClampJointToSkeleton";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { jointFollowTurn } from "./jointFollowTurn";
import { listJointFollows } from "./listJointFollows";
import { prepareDecomposeJointRotation } from "./prepareDecomposeJointRotation";
import { prepareJointToQuaternion } from "./prepareJointToQuaternion";
import { prepareResolvePose } from "./prepareResolvePose";
import { segmentRaise } from "./segmentRaise";

/** Degrees below which a turn is the rounding of a segment at its first raise. */
const LEAST: number = 1e-9;

/**
 * Prepare to complete a pose with the joints that turn along with a raised
 * segment ({@link IAutoMovieJointFollow}).
 *
 * The carried joint gives back what the following one adds, so its segment
 * stands as the pose says. Where that would take a joint in range past its
 * range, it is clamped as any other, by its clinical angles, which mean the
 * same on every body and which every check of a pose reads. Under a limit of swing and twist the segment
 * then turns less about itself and keeps its direction. A pose is completed
 * before it is clamped, because its raise is that of both joints.
 *
 * @param skeleton Rig whose follows, or the humanoid defaults, are applied.
 * @param jointAxes Clinical axes of the bones that declare none.
 * @param restFrames Clinical rest frames, where given.
 * @returns The completion. A pose in which nothing follows returns itself.
 */
export function prepareFollowPose(
  skeleton: IAutoMovieSkeleton,
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): (pose: IAutoMoviePose) => IAutoMoviePose {
  const axes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> =
    skeletonJointAxes(skeleton, jointAxes);
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    skeleton.bones.map((bone) => [bone.bone, bone]),
  );
  const resolve: ReturnType<typeof prepareResolvePose> = prepareResolvePose(
    skeleton,
    jointAxes,
    restFrames,
  );
  const clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose =
    prepareClampJointToSkeleton(skeleton, HUMANOID_JOINT_AXES);
  const rest: IAutoMovieResolvedBone[] = resolve({
    skeleton: skeleton.id,
    root: null,
    joints: [],
  });
  const steps = listJointFollows(skeleton).map((follow) => {
    const joint: IAutoMovieBone = bones.get(follow.bone)!;
    const carried: IAutoMovieBone = bones.get(follow.of)!;
    return {
      follow,
      parent: joint.parent,
      back: Q.inverse(rotationOf(joint.parent, rest)),
      turn: joint.rest.rotation,
      ride: carried.rest.rotation,
      neutral: restFrames?.[follow.bone]?.[follow.axis]?.neutral ?? 0,
      compose: prepareJointToQuaternion(
        axes[follow.bone],
        restFrames?.[follow.bone],
      ),
      read: prepareDecomposeJointRotation(
        axes[follow.of],
        restFrames?.[follow.of],
        {
          bone: follow.of,
          constraint: readJointRomConstraint(follow.of, carried.constraint),
        },
      ),
    };
  });

  return (pose: IAutoMoviePose): IAutoMoviePose => {
    let joints: IAutoMovieJointPose[] = pose.joints;
    for (const step of steps) {
      const { bone, axis, of }: IAutoMovieJointFollow = step.follow;
      const stated: IAutoMovieJointPose = [...joints].reverse().find(
        (joint): boolean => joint.bone === bone,
      ) ?? { bone, flexion: null, abduction: null, twist: null };
      if (stated[axis] !== null) continue;
      const posed: IAutoMovieResolvedBone[] = resolve({ ...pose, joints });
      const base: IAutoMovieQuaternion = rotationOf(step.parent, posed);
      const turn: number = jointFollowTurn(
        step.follow,
        segmentRaise(step.follow, posed, Q.multiply(base, step.back)),
      );
      if (turn < LEAST) continue;
      const turned: IAutoMovieJointPose = {
        ...stated,
        [axis]: step.neutral + turn,
      };
      const placed: IAutoMovieQuaternion = Q.multiply(
        Q.multiply(Q.multiply(base, step.turn), step.compose(turned)),
        step.ride,
      );
      const given: IAutoMovieJointPose | undefined = [...joints]
        .reverse()
        .find((joint): boolean => joint.bone === of);
      const back: IAutoMovieJointPose = {
        bone: of,
        ...step.read(Q.multiply(Q.inverse(placed), rotationOf(of, posed))),
      };
      joints = [
        ...joints.filter((joint): boolean => joint.bone !== bone && joint.bone !== of),
        turned,
        given === undefined || sameAngles(clamp(given), given)
          ? clamp(back)
          : back,
      ];
    }
    return joints === pose.joints ? pose : { ...pose, joints };
  };
}

function sameAngles(a: IAutoMovieJointPose, b: IAutoMovieJointPose): boolean {
  return (
    a.flexion === b.flexion && a.abduction === b.abduction && a.twist === b.twist
  );
}

/** World rotation of a bone, or none above the root. */
function rotationOf(
  name: AutoMovieHumanoidBone | null,
  bones: readonly IAutoMovieResolvedBone[],
): IAutoMovieQuaternion {
  return (
    bones.find(({ bone }): boolean => bone === name)?.worldRotation ??
    Q.identity()
  );
}
