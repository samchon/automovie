import type { IGltfStructure } from "../IGltfStructure";

/**
 * Whether only the Draco stream of a primitive holds its positions or its indices.
 * Their accessors then have no bytes and would read as zeros.
 *
 * @reference [Khronos glTF](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_draco_mesh_compression/README.md):
 *   an accessor of a compressed primitive may omit its `bufferView`
 */
export function isGltfDracoOnly(
  { source }: IGltfStructure,
  { attributes, indices, extensions }: Readonly<Record<string, unknown>>,
): boolean {
  if (
    (extensions as Record<string, unknown> | null | undefined)
      ?.KHR_draco_mesh_compression === undefined
  )
    return false;
  return [
    (attributes as Record<string, unknown>).POSITION,
    indices,
  ].some((index: unknown): boolean => {
    const accessor: Record<string, unknown> | null | undefined =
      typeof index === "number"
        ? (source.accessors[index] as Record<string, unknown> | null | undefined)
        : undefined;
    return (
      accessor !== null &&
      accessor !== undefined &&
      accessor.bufferView === undefined &&
      accessor.sparse === undefined
    );
  });
}
