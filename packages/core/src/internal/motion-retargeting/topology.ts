import type { IAutoMovieCoreMotionRetargetChains as Chains } from "../../motion/retarget/IAutoMovieCoreMotionRetargetChains";

export function topology(bones: readonly Chains.IBone[]): number[] {
  return bones.map((bone, i) => {
    if (bones.findIndex((b) => b.id === bone.id) !== i) return -2;
    if (bone.parent === null) return -1;
    const parent = bones.findIndex((b) => b.id === bone.parent);
    return parent >= 0 && parent < i ? parent : -2;
  });
}
