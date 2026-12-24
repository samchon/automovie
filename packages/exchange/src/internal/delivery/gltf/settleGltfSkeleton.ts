import type {
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { levelGltfTransform } from "./levelGltfTransform";

/**
 * The tree of joints that a skeleton states. The first joint of a name stands, a joint
 * whose parent is missing or below itself hangs from the root, and a rotation without
 * a direction turns nothing.
 *
 * @param tell Receives each joint that is changed.
 */
export function settleGltfSkeleton(
  skeleton: IAutoMovieSkeleton,
  tell: (joint: string, reason: string) => void,
): IAutoMovieSkeleton {
  const joints: Map<string, Joint> = new Map();
  const bones: IAutoMovieBone[] = collect(skeleton.bones);
  const helpers: IAutoMovieHelperBone[] = collect(skeleton.helpers ?? []);
  const parents: Map<string, string | null> = new Map();
  for (const { bone, parent } of joints.values()) {
    if (parent !== null && !joints.has(parent)) {
      tell(
        bone,
        `Its parent "${parent}" is missing. The joint hangs from the root.`,
      );
      parents.set(bone, null);
    } else parents.set(bone, parent);
  }
  const rooted: Set<string> = new Set();
  for (const name of joints.keys()) {
    const branch: Set<string> = new Set();
    for (
      let id: string | null = name;
      id !== null && !rooted.has(id);
      id = parents.get(id)!
    ) {
      branch.add(id);
      const parent: string | null = parents.get(id)!;
      if (parent === null || !branch.has(parent)) continue;
      tell(
        id,
        `Its parent "${parent}" hangs below it. The joint hangs from the root.`,
      );
      parents.set(id, null);
    }
    for (const id of branch) rooted.add(id);
  }
  return {
    ...skeleton,
    bones: bones.map(place),
    ...(skeleton.helpers ? { helpers: helpers.map(place) } : {}),
  };

  function collect<T extends Joint>(records: readonly T[]): T[] {
    return records.filter((record: T): boolean => {
      if (joints.has(record.bone)) {
        tell(
          record.bone,
          "Another joint has the same name. The first one is written.",
        );
        return false;
      }
      joints.set(record.bone, record);
      return true;
    });
  }

  function place<T extends Joint>(joint: T): T {
    const parent: string | null = parents.get(joint.bone)!;
    const directed: boolean = levelGltfTransform(joint.rest) !== null;
    if (!directed)
      tell(joint.bone, "Its rest rotation has no direction. The joint is written unturned.");
    if (directed && parent === joint.parent) return joint;
    return {
      ...joint,
      parent: parent as T["parent"],
      rest: directed
        ? joint.rest
        : { ...joint.rest, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }
}

type Joint = IAutoMovieBone | IAutoMovieHelperBone;
