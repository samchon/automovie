import type { IAutoMovieAreaLight } from "@automovie/interface";

import type { IGltfAsset } from "./IGltfAsset";

/**
 * Write a finite emitter as a flat mesh that glows.
 *
 * The panel lies in its node's XY plane and faces -Z, where it emits. Its
 * emission is a luminance in nits, as the intensity of the source. A recipient
 * without `KHR_materials_emissive_strength` receives the product of color and
 * intensity up to one, and no channel can move it there.
 *
 * @param color Linear RGB in the recipient's domain.
 * @param strong Whether the recipient reads the emissive strength.
 * @returns The mesh index, or `null` when the file has no room for the panel.
 * @reference [glTF KHR_materials_emissive_strength](https://github.com/KhronosGroup/glTF):
 * emissive strength extension
 */
export function writeGltfPanel(
  asset: IGltfAsset,
  { id, width, height, intensity }: IAutoMovieAreaLight,
  color: readonly number[],
  strong: boolean,
): number | null {
  const x: number = Math.fround(width / 2);
  const y: number = Math.fround(height / 2);
  const { buffer }: IGltfAsset = asset;
  const values: Float32Array = Float32Array.of(
    -x,
    -y,
    0,
    -x,
    y,
    0,
    x,
    y,
    0,
    -x,
    -y,
    0,
    x,
    y,
    0,
    x,
    -y,
    0,
  );
  const offset: number = Math.ceil(buffer.length / 4) * 4;
  if (values.byteLength > buffer.limit - offset) return null;
  const position: number = buffer.accessors.length;
  buffer.accessors.push({
    bufferView: buffer.views.length,
    componentType: 5126,
    type: "VEC3",
    count: values.length / 3,
    min: [-x, -y, 0],
    max: [x, y, 0],
  });
  buffer.views.push({
    buffer: 0,
    byteOffset: offset,
    byteLength: values.byteLength,
    target: 34962,
  });
  buffer.streams.push({ offset, component: 5126, values });
  buffer.length = offset + values.byteLength;
  if (strong) asset.required.add("KHR_materials_emissive_strength");
  asset.materials.push({
    name: asset.name("material", id),
    pbrMetallicRoughness: {
      baseColorFactor: [0, 0, 0, 1],
      metallicFactor: 0,
      roughnessFactor: 1,
    },
    emissiveFactor: strong
      ? color
      : color.map((value: number): number => Math.min(1, value * intensity)),
    extensions: strong
      ? { KHR_materials_emissive_strength: { emissiveStrength: intensity } }
      : undefined,
  });
  asset.meshNames.push(asset.name("mesh", id));
  return (
    asset.meshes.push([
      {
        attributes: { POSITION: position },
        material: asset.materials.length - 1,
      },
    ]) - 1
  );
}
