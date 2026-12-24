import type { IAutoMovieBone, IAutoMovieSkeleton } from "@automovie/interface";

/**
 * List a rig's limbs: every run of joints that carry one child each.
 *
 * A limb starts at the root or right after a joint that branches, and ends at
 * the next joint that branches or carries nothing. The joint tree alone decides
 * it, so an arm, a neck, a tail and a crane's boom are found the same way.
 */
export function listRigLimbs(
  skeleton: Pick<IAutoMovieSkeleton, "bones">,
): IAutoMovieBone[][] {
  const children: Map<IAutoMovieBone["parent"], IAutoMovieBone[]> = new Map();
  for (const bone of skeleton.bones) {
    const siblings: IAutoMovieBone[] | undefined = children.get(bone.parent);
    if (siblings === undefined) children.set(bone.parent, [bone]);
    else siblings.push(bone);
  }
  const limbs: IAutoMovieBone[][] = [];
  const starts: IAutoMovieBone[] = [...(children.get(null) ?? [])];
  for (let index: number = 0; index < starts.length; ++index) {
    const limb: IAutoMovieBone[] = [starts[index]!];
    let next: readonly IAutoMovieBone[] = children.get(limb[0]!.bone) ?? [];
    while (next.length === 1) {
      limb.push(next[0]!);
      next = children.get(next[0]!.bone) ?? [];
    }
    limbs.push(limb);
    starts.push(...next);
  }
  return limbs;
}
