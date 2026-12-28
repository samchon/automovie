/** Read optional glTF morph target names from `mesh.extras.targetNames`. */
export function readGltfTargetNames(
  rawMesh: Record<string, unknown>,
): readonly string[] {
  const extras: unknown = rawMesh.extras;
  if (
    typeof extras === "object" &&
    extras !== null &&
    Array.isArray((extras as Record<string, unknown>).targetNames)
  ) {
    return (
      (extras as Record<string, unknown>).targetNames as unknown[]
    ).map((name: unknown, i: number): string =>
      typeof name === "string" && name.length > 0 ? name : `target_${i}`,
    );
  }
  return [];
}
