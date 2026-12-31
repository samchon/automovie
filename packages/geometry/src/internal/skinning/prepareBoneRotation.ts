import type { IAutoMovieQuaternion, IAutoMovieResolvedBone } from "@automovie/interface";

/** Resolve in pose order on the first miss, without reordering the supplied bones. */
export function prepareBoneRotation(
  posed: readonly IAutoMovieResolvedBone[],
): (name: string, hintIndex: number) => IAutoMovieQuaternion {
  let indexed: Map<string, IAutoMovieResolvedBone> | undefined;
  return (name, hintIndex) => {
    const direct = posed[hintIndex];
    if (direct?.bone === name) return direct.worldRotation;
    if (!indexed) {
      indexed = new Map();
      for (const entry of posed) {
        const id = entry.bone;
        if (!indexed.has(id)) indexed.set(id, entry);
      }
    }
    const found = indexed.get(name);
    if (!found)
      throw new Error(`A rotation was asked for the bone "${name}", which the pose lacks.`);
    return found.worldRotation;
  };
}
