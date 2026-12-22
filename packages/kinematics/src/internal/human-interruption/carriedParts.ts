import type { AutoMovieHumanLimb, AutoMovieHumanoidBone as Bone } from "@automovie/interface";

import type { ICutDecay } from "./ICutDecay";

/**
 * Tell what the motion of an interrupted action may move after its cut.
 *
 * A limb that touches something and has no goal of its own stays on it only while
 * nothing above it moves. The root therefore stays with it, and the trunk too
 * where it is an arm.
 *
 * @param keep What the rules of the cut keep.
 * @param resting The limbs in contact that have no goal of their own.
 */
export function carriedParts(
  keep: ICutDecay["keep"],
  resting: readonly AutoMovieHumanLimb[],
): (part: Bone | "root") => boolean {
  const guards: boolean = keep.includes("guard"), grips: boolean = keep.includes("grip");
  const armed: boolean = resting.some((limb) => limb.endsWith("Arm"));
  return (part) => {
    if (part === "root") return !resting.length;
    const limb: AutoMovieHumanLimb | null = limbOf(part);
    if (limb === null) return !armed;
    return !resting.includes(limb) && !(guards && limb.endsWith("Arm")) &&
      !(grips && /Thumb|Index|Middle|Ring|Little/.test(part));
  };
}

/** The limb whose place a bone changes, null for the trunk and the head. */
function limbOf(bone: Bone): AutoMovieHumanLimb | null {
  const side = bone.startsWith("left") ? "left" : bone.startsWith("right") ? "right" : null;
  return side === null || /Eye/.test(bone) ? null : /Leg|Foot|Toes/.test(bone) ? `${side}Leg` : `${side}Arm`;
}
