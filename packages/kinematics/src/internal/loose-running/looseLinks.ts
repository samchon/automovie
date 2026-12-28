import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * Numbers of the links whose own joint moves by its mechanics, rising.
 *
 * @param part Number of one loose part, or `null` for all of the rig.
 */
export function looseLinks(
  { rig, links }: IAutoMovieResolvedRig,
  part: number | null = null,
): readonly number[] {
  const looseList = rig.loose;
  if (looseList === undefined || looseList.length === 0) return [];
  const names: Set<string> = new Set();
  if (part === null) {
    for (let i: number = 0; i < looseList.length; ++i) {
      const loose = looseList[i]!;
      if (loose.type === "joints")
        for (let j: number = 0; j < loose.joints.length; ++j)
          names.add(loose.joints[j]!);
    }
  } else {
    const loose = looseList[part];
    if (loose?.type === "joints")
      for (let j: number = 0; j < loose.joints.length; ++j)
        names.add(loose.joints[j]!);
  }
  if (names.size === 0) return [];
  const joints = rig.joints!;
  const out: number[] = [];
  for (let link: number = 0; link < links.length; ++link) {
    const joint: number = links[link]!.joint;
    if (joint >= 0 && names.has(joints[joint]!.id)) out.push(link);
  }
  return out;
}
