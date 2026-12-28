import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { IBakedUvTransform } from "./IBakedUvTransform";

/**
 * Remap sparse `TEXCOORD_n` indices and bake non-uniform-scale+rotation
 * `KHR_texture_transform` matrices into dedicated UV sets when needed.
 *
 * @param primitive Name of the primitive within the file, for a material of its own.
 */
export function resolveGltfPrimitiveMaterial(
  materialId: string,
  primitive: string,
  materials: Map<string, IAutoMovieMaterial>,
  bakedUvTransforms: ReadonlyMap<string, ReadonlyMap<string, IBakedUvTransform>>,
  uvSlotMap: ReadonlyMap<number, number>,
  uvByOriginalSlot: ReadonlyMap<number, Float32Array>,
  compactUvs: Float32Array[],
): string {
  const base: IAutoMovieMaterial | undefined = materials.get(materialId);
  if (!base) return materialId;
  const bakedMap: ReadonlyMap<string, IBakedUvTransform> | undefined =
    bakedUvTransforms.get(materialId);
  let hasRemap: boolean = false;
  for (const [orig, compact] of uvSlotMap)
    if (orig !== compact) {
      hasRemap = true;
      break;
    }
  if (!hasRemap && (!bakedMap || bakedMap.size === 0)) return materialId;

  const cloned: IAutoMovieMaterial = {
    ...base,
    id: `${materialId}_p${primitive}`,
  };
  function adjustSlot(
    slotKey: string,
    tex: IAutoMovieTextureReference | string | null | undefined,
  ): IAutoMovieTextureReference | string | null | undefined {
    if (!tex || typeof tex === "string") return tex;
    const baked: IBakedUvTransform | undefined = bakedMap?.get(slotKey);
    if (baked) {
      const sourceUv: Float32Array | undefined = uvByOriginalSlot.get(
        baked.sourceTexCoord,
      );
      if (sourceUv) {
        const out: Float32Array = new Float32Array(sourceUv.length);
        const c: number = AutoMovieGeometryMath.cos(baked.rotationRad);
        const s: number = AutoMovieGeometryMath.sin(baked.rotationRad);
        // glTF KHR_texture_transform: T(offset) * R(rotation) * S(scale).
        for (let i: number = 0; i < sourceUv.length; i += 2) {
          const u: number = sourceUv[i]!;
          const v: number = sourceUv[i + 1]!;
          out[i] = c * baked.scaleX * u + s * baked.scaleY * v + baked.offsetX;
          out[i + 1] =
            -s * baked.scaleX * u + c * baked.scaleY * v + baked.offsetY;
        }
        const newSlot: number = compactUvs.length;
        compactUvs.push(out);
        return { ...tex, texCoord: newSlot };
      }
    }
    const orig: number = tex.texCoord ?? 0;
    const mapped: number | undefined = uvSlotMap.get(orig);
    if (mapped !== undefined && mapped !== orig)
      return { ...tex, texCoord: mapped };
    return tex;
  }

  cloned.baseColorTexture = adjustSlot(
    "baseColorTexture",
    cloned.baseColorTexture,
  ) as IAutoMovieMaterial["baseColorTexture"];
  if (cloned.metallicRoughnessTexture !== undefined)
    cloned.metallicRoughnessTexture = adjustSlot(
      "metallicRoughnessTexture",
      cloned.metallicRoughnessTexture,
    ) as IAutoMovieMaterial["metallicRoughnessTexture"];
  if (cloned.normalTexture !== undefined)
    cloned.normalTexture = adjustSlot(
      "normalTexture",
      cloned.normalTexture,
    ) as IAutoMovieMaterial["normalTexture"];
  if (cloned.occlusionTexture !== undefined)
    cloned.occlusionTexture = adjustSlot(
      "occlusionTexture",
      cloned.occlusionTexture,
    ) as IAutoMovieMaterial["occlusionTexture"];
  if (cloned.emissiveTexture !== undefined)
    cloned.emissiveTexture = adjustSlot(
      "emissiveTexture",
      cloned.emissiveTexture,
    ) as IAutoMovieMaterial["emissiveTexture"];
  if (cloned.thicknessTexture !== undefined)
    cloned.thicknessTexture = adjustSlot(
      "thicknessTexture",
      cloned.thicknessTexture,
    ) as IAutoMovieMaterial["thicknessTexture"];
  if (cloned.specularIntensityTexture !== undefined)
    cloned.specularIntensityTexture = adjustSlot(
      "specularIntensityTexture",
      cloned.specularIntensityTexture,
    ) as IAutoMovieMaterial["specularIntensityTexture"];
  if (cloned.anisotropy?.texture)
    cloned.anisotropy = {
      ...cloned.anisotropy,
      texture: adjustSlot(
        "anisotropy.texture",
        cloned.anisotropy.texture,
      ) as NonNullable<IAutoMovieMaterial["anisotropy"]>["texture"],
    };

  materials.set(cloned.id, cloned);
  return cloned.id;
}
