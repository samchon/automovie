import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * The line of the bar a power grip wraps: of the object's capsule colliders,
 * the one whose core passes nearest the palm, when the palm lies within the
 * bar's diameter of that core. A grasp lays the palm on the near surface of
 * the part it wraps (`HumanGraspHand`), so that is the bar the closing fist is
 * around (a carton's side rail among its box and its other handles). Its core
 * axis, unit, in the frame the colliders are given in; none where no bar is
 * gripped, and the fingers close as they rest.
 * Parameter colliders: The object's colliders, in the rest hand's frame.
 * Parameter socket: The rest hand's flat palm point, same frame.
 * Returns: The line, or none.
 */
/*
 * The named phalanges as colliders on the rest hand under a hand's angles:
 * each bone's own capsules from the body's profile, at the bone's resolved
 * frame.
 */
export function prepareHumanGripPhalanges(
  body: IAutoMovieMotionHumanBody,
  names: readonly AutoMovieHumanoidBone[],
  neighbour?: AutoMovieHumanoidBone,
  overlap?: IAutoMovieCurlChainUntilContact.IRestOverlap,
): (
  joints: IAutoMovieMotionHumanPosture["joints"],
) => IAutoMovieCurlChainUntilContact.ICollider[] {
  const skeleton: string = body.skeleton.id;
  const posed: IHumanPoseBones = preparePoseBones(
    body,
    names.filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  );
  const capsules: readonly ICapsule[] = names.flatMap(
    (name: AutoMovieHumanoidBone): ICapsule[] =>
      (
        body.profile.segments.find(
          (s: IAutoMoviePhysicalSegment): boolean => s.bone === name,
        )?.shapes ?? []
      )
        .filter(
          (shape: IAutoMoviePhysicalShape): shape is ICapsule["shape"] =>
            shape.kind === "capsule",
        )
        .map(
          (shape: ICapsule["shape"], at: number): ICapsule => ({
            index: AutoMovieEngineBoneIndex[name],
            shape,
            rest:
              name === neighbour && overlap !== undefined && at === 0
                ? { restOverlap: overlap }
                : {},
          }),
        ),
  );
  return (
    joints: IAutoMovieMotionHumanPosture["joints"],
  ): IAutoMovieCurlChainUntilContact.ICollider[] => {
    const resolved: IAutoMovieResolvedBones = posed({
      skeleton,
      root: null,
      joints: (
        Object.entries(joints) as [
          AutoMovieHumanoidBone,
          readonly [number, number, number],
        ][]
      ).map(([bone, [flexion, abduction, twist]]): IAutoMovieJointPose => ({
        bone,
        flexion,
        abduction,
        twist,
      })),
    });
    const out: IAutoMovieCurlChainUntilContact.ICollider[] = [];
    for (const { index, shape, rest } of capsules) {
      const placed: IAutoMovieResolvedBone | undefined = resolved[index];
      if (placed === undefined) continue;
      out.push({
        shape,
        frame: {
          position: placed.worldPosition,
          rotation: placed.worldRotation,
        },
        ...rest,
      });
    }
    return out;
  };
}

/*
 * A capsule of a named phalanx: its bone's index, its shape and the overlap it
 * rests with.
 */
interface ICapsule {
  index: number;
  shape: Extract<IAutoMoviePhysicalShape, { kind: "capsule" }>;
  rest: Pick<IAutoMovieCurlChainUntilContact.ICollider, "restOverlap">;
}
