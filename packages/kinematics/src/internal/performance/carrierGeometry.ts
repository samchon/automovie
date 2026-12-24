import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import type { IBodyGeometry } from "./IBodyGeometry";

/** Skip control bones when excluding adjacent physical carriers from self pairs. */
export function carrierGeometry(
  parents: ReadonlyMap<Bone, Bone | null>,
  solids: IAutoMovieModelProducts["solids"],
): IBodyGeometry | null {
  const segments = Object.entries(solids).map(([bone, shapes]) => ({
    bone,
    shapes,
  }));
  const joints: Array<IBodyGeometry["joints"][number]> = [];
  const carriers = new Set(segments.map((s) => s.bone));
  for (const [child, first] of parents) {
    if (!carriers.has(child)) continue;
    let parent = first;
    while (parent && !carriers.has(parent))
      parent = parents.get(parent) ?? null;
    if (parent) joints.push({ parent, child });
  }
  for (const name of parents.keys()) carriers.delete(name);
  return carriers.size ? null : { segments, joints };
}
