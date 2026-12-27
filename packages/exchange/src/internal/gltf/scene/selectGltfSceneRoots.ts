import type { IGltfStructure } from "../IGltfStructure";

/**
 * Select the root node indices of the active glTF scene, falling back to all
 * top-level parentless nodes when the document declares no scene.
 */
export function selectGltfSceneRoots(structure: IGltfStructure): number[] {
  const scenes: unknown = structure.document.scenes;
  if (Array.isArray(scenes) && scenes.length > 0) {
    const index: number =
      typeof structure.document.scene === "number" &&
      structure.document.scene >= 0 &&
      structure.document.scene < scenes.length
        ? structure.document.scene
        : 0;
    const scene: unknown = scenes[index];
    if (
      typeof scene === "object" &&
      scene !== null &&
      Array.isArray((scene as Record<string, unknown>).nodes)
    ) {
      return ((scene as Record<string, unknown>).nodes as unknown[]).filter(
        (n: unknown): n is number =>
          typeof n === "number" &&
          Number.isInteger(n) &&
          n >= 0 &&
          n < structure.nodes.length,
      );
    }
  }
  const roots: number[] = [];
  for (let i: number = 0; i < structure.nodes.length; ++i)
    if (structure.parentByIndex[i] === undefined) roots.push(i);
  return roots;
}
