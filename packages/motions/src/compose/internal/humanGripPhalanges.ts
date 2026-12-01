import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { poseBones } from "../../posture/internal/poseBones";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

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
export function humanGripPhalanges(
  body: IAutoMovieMotionHumanBody,
  joints: IAutoMovieMotionHumanPosture["joints"],
  names: readonly AutoMovieHumanoidBone[],
  neighbour?: AutoMovieHumanoidBone,
  overlap?: IAutoMovieCurlChainUntilContact.IRestOverlap,
): IAutoMovieCurlChainUntilContact.ICollider[] {
  const resolved: IAutoMovieResolvedBones = poseBones(
    body,
    {
      skeleton: body.skeleton.id,
      root: null,
      joints: (Object.keys(joints) as AutoMovieHumanoidBone[]).map(
        (bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
          const [flexion, abduction, twist] = joints[bone]!;
          return { bone, flexion, abduction, twist };
        },
      ),
    },
    names.filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    ),
  );
  const out: IAutoMovieCurlChainUntilContact.ICollider[] = [];
  for (const name of names) {
    const placed: IAutoMovieResolvedBone | undefined =
      resolved[AutoMovieEngineBoneIndex[name]];
    const segment: IAutoMoviePhysicalSegment | undefined =
      body.profile.segments.find(
        (s: IAutoMoviePhysicalSegment): boolean => s.bone === name,
      );
    if (placed === undefined || segment === undefined) continue;
    for (const shape of segment.shapes)
      if (shape.kind === "capsule")
        out.push({
          shape,
          frame: {
            position: placed.worldPosition,
            rotation: placed.worldRotation,
          },
          ...(name === neighbour &&
          overlap !== undefined &&
          shape === segment.shapes.find((shape) => shape.kind === "capsule")
            ? { restOverlap: overlap }
            : {}),
        });
  }
  return out;
}
