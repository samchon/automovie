import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose as Joint,
} from "@automovie/interface";

import type { ITravelPose } from "../human-travel/ITravelPose";
import type { IFloorPalm } from "./IFloorPalm";

/**
 * Land a palm on the way to a rest and keep it where it landed.
 *
 * The palm lands at the first measured instant of the transfer's second half from
 * which the arm reaches its place all the way to the rest. The trunk leans over it
 * until it lands and rises to the lean of the rest while the body settles.
 *
 * @param props.path The transfer to the rest, without the lean.
 */
export function prepareFloorLanding(props: {
  start: number;
  end: number;
  palm: IFloorPalm;
  path: (second: number) => ITravelPose;
}): { landing: number; read: (pose: ITravelPose, second: number) => ITravelPose } {
  const { start, end, palm, path } = props;
  const jerk: Sampling.IMinimumJerk = Sampling.prepareMinimumJerk();
  function share(from: number, to: number, second: number): number {
    return second >= to
      ? 1
      : second <= from
        ? 0
        : jerk.share((second - from) / (to - from));
  }
  function lean(second: number, landing: number): number {
    if (landing === end) return palm.settled * share(start, end, second);
    return second <= landing
      ? palm.reach * share(start, landing, second)
      : palm.reach + (palm.settled - palm.reach) * share(landing, end, second);
  }

  const half: number = PARTS / 2;
  const seconds: readonly number[] = Array.from(
    { length: half + 1 },
    (_, i): number =>
      i === half ? end : start + (end - start) * (half + i) / PARTS,
  );
  const poses: readonly ITravelPose[] = seconds.map(path);
  function bent(i: number, landing: number): readonly Joint[] {
    return palm.lean(poses[i]!.joints, lean(seconds[i]!, landing));
  }
  const first: number = seconds.findIndex((landing, from): boolean => from < half && poses.every((
    pose,
    i,
  ): boolean =>
    i < from || i === half || palm.fit(pose.root, bent(i, landing)) !== undefined));
  const landing: number = first < 0 ? end : seconds[first]!;

  const arm: readonly Bone[] = palm.limb === "leftArm"
    ? ["leftUpperArm", "leftLowerArm", "leftHand"]
    : ["rightUpperArm", "rightLowerArm", "rightHand"];
  const entered: ReadonlyMap<Bone, Joint> = pick(path(start).joints);
  const landed: ReadonlyMap<Bone, Joint> = pick(
    first < 0
      ? palm.joints
      : palm.fit(poses[first]!.root, bent(first, landing))!,
  );
  function pick(joints: readonly Joint[]): ReadonlyMap<Bone, Joint> {
    return new Map(
      joints.filter(({ bone }): boolean => arm.includes(bone)).map(
        (joint): [Bone, Joint] => [joint.bone, joint],
      ),
    );
  }
  function approach(joint: Joint, progress: number): Joint {
    const from: Joint | undefined = entered.get(joint.bone), to: Joint | undefined = landed.get(joint.bone);
    if (!from || !to) return joint;
    function mix(axis: "flexion" | "abduction" | "twist"): number {
      return (from![axis] ??
        0) +
        progress * ((to![axis] ??
        0) -
        (from![axis] ??
        0));
    }
    return {
      bone: joint.bone,
      flexion: mix("flexion"),
      abduction: mix("abduction"),
      twist: mix("twist"),
    };
  }
  return {
    landing,
    read(pose: ITravelPose, second: number): ITravelPose {
      const joints: readonly Joint[] = palm.lean(
        pose.joints,
        lean(second, landing),
      );
      if (second < landing) {
        const progress: number = share(start, landing, second);
        return {
          ...pose,
          joints: joints.map((joint): Joint => approach(joint, progress)),
        };
      }
      return {
        ...pose,
        joints,
        limbs: { ...pose.limbs, [palm.limb]: palm.goal },
      };
    },
  };
}

/** Equal parts of a transfer at which the reach of a planted palm is measured. */
const PARTS = 24;
