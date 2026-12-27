/** Read a glTF morph weight array from a node or mesh, keeping non-numbers as NaN. */
export function readGltfMorphWeights(
  raw: unknown,
): readonly number[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  return raw.map((value: unknown): number =>
    typeof value === "number" ? value : Number.NaN,
  );
}
