import type { IBinding } from "../binding/IBinding";
import type { IStagedScene } from "../staged/IStagedScene";

/** A timed replacement continues to ride until the staged body takes over. */
export function replacedPaths(
  scene: IStagedScene,
  staging: IBinding["staging"],
): readonly (readonly string[])[] {
  const paths: (readonly string[])[] = [];
  for (const [id, placement] of scene.placed)
    if (staging.replaces.get(id)?.from === undefined) paths.push(placement.path);
  return paths;
}
