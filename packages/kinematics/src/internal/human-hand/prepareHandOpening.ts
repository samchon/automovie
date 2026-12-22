import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { digitChains } from "./digitChains";
import { openPalmThumb } from "./openPalmThumb";

/**
 * Prepare the digits of a hand that comes to a palm contact: the thumb out of
 * the palm's plane, and the fingers flat where the palm lies on a surface rather
 * than in another hand.
 *
 * @returns The body with the digits opened by a share, undefined for a rig
 *   without digits.
 */
export function prepareHandOpening(
  rig: IRig | undefined,
  side: AutoMovieHumanSide,
  flat: boolean,
): ((owner: Reader.ISubject, share: number) => { pose: IAutoMoviePose; bones: IAutoMovieResolvedBones }) | undefined {
  const skeleton = rig?.skeleton;
  const resolve = rig?.resolve;
  if (!rig || !skeleton || !resolve) return undefined;
  const joints: IAutoMovieJointPose[] = [...openPalmThumb(rig, side) ?? []];
  if (flat) for (const [digit, chain] of Object.entries(digitChains(side))) {
    if (digit === "thumb") continue;
    for (const bone of chain) {
      const limit = skeleton.bones.find((item) => item.bone === bone)?.constraint ?? (rig.human ? Range[bone] : undefined);
      const straight = (axis: "flexion" | "abduction" | "twist"): number =>
        limit?.[axis] ? Math.min(Math.max(0, limit[axis].min), limit[axis].max) : 0;
      joints.push({ bone, flexion: straight("flexion"), abduction: straight("abduction"), twist: straight("twist") });
    }
  }
  if (!joints.length) return undefined;
  const opened: ReadonlySet<Bone> = new Set(joints.map(({ bone }) => bone));
  return (owner, share) => {
    const base: IAutoMoviePose = owner.motion?.pose ?? { skeleton: skeleton.id, root: null, joints: [] };
    const from = new Map(base.joints.filter(({ bone }) => opened.has(bone)).map((joint) => [joint.bone, joint]));
    const mix = (a: number | null | undefined, b: number | null | undefined): number => (a ?? 0) + ((b ?? 0) - (a ?? 0)) * share;
    const pose: IAutoMoviePose = { ...base, joints: [
      ...base.joints.filter(({ bone }) => !opened.has(bone)),
      ...joints.map((joint) => {
        const old = from.get(joint.bone);
        return { bone: joint.bone, flexion: mix(old?.flexion, joint.flexion),
          abduction: mix(old?.abduction, joint.abduction), twist: mix(old?.twist, joint.twist) };
      }),
    ] };
    return { pose, bones: resolve(pose) };
  };
}
