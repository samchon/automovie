import type {
  IAutoMovieMaterial,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { IGltfStructure } from "../IGltfStructure";
import type { IBakedUvTransform } from "./IBakedUvTransform";
import type { IDecodedGltfMaterials } from "./IDecodedGltfMaterials";

/**
 * Decode glTF 2.0 PBR materials, texture bindings, samplers and supported
 * `KHR_materials_*` extensions into AutoMovie material records.
 */
export function decodeGltfMaterials(
  structure: IGltfStructure,
): IDecodedGltfMaterials {
  const result: Map<string, IAutoMovieMaterial> = new Map();
  const bakedUvTransforms: Map<string, Map<string, IBakedUvTransform>> =
    new Map();
  const materials: unknown = structure.document.materials;
  if (!Array.isArray(materials))
    return { materials: result, bakedUvTransforms };
  const textures: readonly Record<string, unknown>[] = Array.isArray(
    structure.document.textures,
  )
    ? (structure.document.textures as Record<string, unknown>[])
    : [];
  const samplers: readonly Record<string, unknown>[] = Array.isArray(
    structure.document.samplers,
  )
    ? (structure.document.samplers as Record<string, unknown>[])
    : [];

  function bindTexture(
    matId: string,
    slotKey: string,
    info: unknown,
    colorSpace: "srgb" | "linear",
  ): IAutoMovieTextureReference | null {
    if (typeof info !== "object" || info === null) return null;
    const record: Record<string, unknown> = info as Record<string, unknown>;
    if (typeof record.index !== "number") return null;
    const tex: Record<string, unknown> | undefined = textures[record.index];
    if (!tex || typeof tex.source !== "number") return null;
    let texCoord: number =
      typeof record.texCoord === "number" ? record.texCoord : 0;
    let transform: IAutoMovieTextureReference.ITransform | undefined;
    const ext: unknown =
      typeof record.extensions === "object" && record.extensions !== null
        ? (record.extensions as Record<string, unknown>).KHR_texture_transform
        : undefined;
    if (typeof ext === "object" && ext !== null) {
      const t: Record<string, unknown> = ext as Record<string, unknown>;
      if (typeof t.texCoord === "number") texCoord = t.texCoord;
      const offset: number[] = Array.isArray(t.offset)
        ? (t.offset as number[])
        : [0, 0];
      const scale: number[] = Array.isArray(t.scale)
        ? (t.scale as number[])
        : [1, 1];
      const ox: number = offset[0] ?? 0;
      const oy: number = offset[1] ?? 0;
      const sx: number = scale[0] ?? 1;
      const sy: number = scale[1] ?? 1;
      const rotationRad: number =
        typeof t.rotation === "number" ? t.rotation : 0;
      const uniformOrUnrotated: boolean =
        rotationRad === 0 ||
        Math.abs(sx - sy) <= 1e-6 * Math.max(1, Math.abs(sx), Math.abs(sy));
      if (uniformOrUnrotated) {
        transform = {
          offset: { x: ox, y: oy },
          scale: { x: sx, y: sy },
          rotationDeg: (rotationRad * 180) / Math.PI,
        };
      } else {
        let map: Map<string, IBakedUvTransform> | undefined =
          bakedUvTransforms.get(matId);
        if (!map) {
          map = new Map();
          bakedUvTransforms.set(matId, map);
        }
        map.set(slotKey, {
          sourceTexCoord: texCoord,
          offsetX: ox,
          offsetY: oy,
          scaleX: sx,
          scaleY: sy,
          rotationRad,
        });
      }
    }
    let sampler: IAutoMovieTextureReference.ISampler | undefined;
    if (typeof tex.sampler === "number" && samplers[tex.sampler]) {
      const s: Record<string, unknown> = samplers[tex.sampler]!;
      sampler = {
        wrapS: wrapMode(s.wrapS),
        wrapT: wrapMode(s.wrapT),
        minFilter: minFilterMode(s.minFilter),
        magFilter: s.magFilter === 9728 ? "nearest" : "linear",
      };
    }
    return {
      asset: `__ext_img_${tex.source}`,
      texCoord,
      coordinateSource: "source-uv",
      colorSpace,
      ...(transform ? { transform } : {}),
      ...(sampler ? { sampler } : {}),
    };
  }

  for (let i: number = 0; i < materials.length; ++i) {
    const entry: unknown = materials[i];
    if (typeof entry !== "object" || entry === null) continue;
    const m: Record<string, unknown> = entry as Record<string, unknown>;
    const matId: string = `__ext_mat_${i}`;
    const pbr: Record<string, unknown> =
      typeof m.pbrMetallicRoughness === "object" &&
      m.pbrMetallicRoughness !== null
        ? (m.pbrMetallicRoughness as Record<string, unknown>)
        : {};
    const baseFactor: readonly number[] = Array.isArray(pbr.baseColorFactor)
      ? (pbr.baseColorFactor as number[])
      : [1, 1, 1, 1];
    // Per glTF 2.0, omitted emissiveFactor defaults to [0, 0, 0].
    const emissiveFactor: readonly number[] = Array.isArray(m.emissiveFactor)
      ? (m.emissiveFactor as number[])
      : [0, 0, 0];
    const hasEmissive: boolean =
      (emissiveFactor[0] ?? 0) > 0 ||
      (emissiveFactor[1] ?? 0) > 0 ||
      (emissiveFactor[2] ?? 0) > 0;
    const emissiveTexture: IAutoMovieTextureReference | null = hasEmissive
      ? bindTexture(matId, "emissiveTexture", m.emissiveTexture, "srgb")
      : null;
    const ext: Record<string, unknown> =
      typeof m.extensions === "object" && m.extensions !== null
        ? (m.extensions as Record<string, unknown>)
        : {};
    const normalInfo: Record<string, unknown> | null =
      typeof m.normalTexture === "object" && m.normalTexture !== null
        ? (m.normalTexture as Record<string, unknown>)
        : null;
    const occlusionInfo: Record<string, unknown> | null =
      typeof m.occlusionTexture === "object" && m.occlusionTexture !== null
        ? (m.occlusionTexture as Record<string, unknown>)
        : null;
    const alphaMode: "mask" | "blend" | "opaque" | undefined =
      m.alphaMode === "MASK"
        ? "mask"
        : m.alphaMode === "BLEND"
          ? "blend"
          : m.alphaMode === "OPAQUE"
            ? "opaque"
            : undefined;

    const material: IAutoMovieMaterial = {
      id: matId,
      name: typeof m.name === "string" ? m.name : null,
      baseColor: {
        r: clamp01(baseFactor[0] ?? 1),
        g: clamp01(baseFactor[1] ?? 1),
        b: clamp01(baseFactor[2] ?? 1),
        a: clamp01(baseFactor[3] ?? 1),
        hex: null,
      },
      metallic: clamp01(
        typeof pbr.metallicFactor === "number" ? pbr.metallicFactor : 1,
      ),
      roughness: clamp01(
        typeof pbr.roughnessFactor === "number" ? pbr.roughnessFactor : 1,
      ),
      emissive: hasEmissive
        ? {
            r: Math.max(0, emissiveFactor[0] ?? 0),
            g: Math.max(0, emissiveFactor[1] ?? 0),
            b: Math.max(0, emissiveFactor[2] ?? 0),
            a: 1,
            hex: null,
          }
        : null,
      opacity: clamp01(baseFactor[3] ?? 1),
      baseColorTexture: bindTexture(
        matId,
        "baseColorTexture",
        pbr.baseColorTexture,
        "srgb",
      ),
      ...(pbr.metallicRoughnessTexture !== undefined
        ? {
            metallicRoughnessTexture: bindTexture(
              matId,
              "metallicRoughnessTexture",
              pbr.metallicRoughnessTexture,
              "linear",
            ),
          }
        : {}),
      ...(normalInfo
        ? {
            normalTexture: bindTexture(
              matId,
              "normalTexture",
              normalInfo,
              "linear",
            ),
            ...(typeof normalInfo.scale === "number"
              ? { normalScale: normalInfo.scale }
              : {}),
          }
        : {}),
      ...(occlusionInfo
        ? {
            occlusionTexture: bindTexture(
              matId,
              "occlusionTexture",
              occlusionInfo,
              "linear",
            ),
            ...(typeof occlusionInfo.strength === "number"
              ? { occlusionStrength: clamp01(occlusionInfo.strength) }
              : {}),
          }
        : {}),
      ...(emissiveTexture ? { emissiveTexture } : {}),
      ...(typeof m.doubleSided === "boolean"
        ? { doubleSided: m.doubleSided }
        : {}),
      ...(alphaMode ? { alphaMode } : {}),
      ...(typeof m.alphaCutoff === "number"
        ? { alphaCutoff: clamp01(m.alphaCutoff) }
        : {}),
    };

    const ior: Record<string, unknown> | undefined =
      ext.KHR_materials_ior as Record<string, unknown> | undefined;
    if (ior && typeof ior.ior === "number" && ior.ior >= 1)
      material.ior = ior.ior;
    const clearcoat: Record<string, unknown> | undefined =
      ext.KHR_materials_clearcoat as Record<string, unknown> | undefined;
    if (clearcoat && typeof clearcoat.clearcoatFactor === "number") {
      material.clearcoat = clamp01(clearcoat.clearcoatFactor);
      if (typeof clearcoat.clearcoatRoughnessFactor === "number")
        material.clearcoatRoughness = clamp01(
          clearcoat.clearcoatRoughnessFactor,
        );
    }
    const transmission: Record<string, unknown> | undefined =
      ext.KHR_materials_transmission as Record<string, unknown> | undefined;
    if (transmission && typeof transmission.transmissionFactor === "number")
      material.transmission = clamp01(transmission.transmissionFactor);
    const volume: Record<string, unknown> | undefined =
      ext.KHR_materials_volume as Record<string, unknown> | undefined;
    if (volume) {
      if (
        typeof volume.thicknessFactor === "number" &&
        volume.thicknessFactor >= 0
      )
        material.thickness = volume.thicknessFactor;
      if (volume.thicknessTexture !== undefined)
        material.thicknessTexture = bindTexture(
          matId,
          "thicknessTexture",
          volume.thicknessTexture,
          "linear",
        );
      // An infinite distance is the default of the format and attenuates nothing.
      if (
        typeof volume.attenuationDistance === "number" &&
        volume.attenuationDistance > 0 &&
        volume.attenuationDistance < Infinity
      ) {
        const ac: number[] = Array.isArray(volume.attenuationColor)
          ? (volume.attenuationColor as number[])
          : [1, 1, 1];
        material.volumeAttenuation = {
          color: {
            r: clamp01(ac[0] ?? 1),
            g: clamp01(ac[1] ?? 1),
            b: clamp01(ac[2] ?? 1),
            a: 1,
            hex: null,
          },
          distance: volume.attenuationDistance,
        };
      }
    }
    const sheen: Record<string, unknown> | undefined =
      ext.KHR_materials_sheen as Record<string, unknown> | undefined;
    if (sheen && Array.isArray(sheen.sheenColorFactor)) {
      const sc: number[] = sheen.sheenColorFactor as number[];
      material.sheen = {
        color: {
          r: clamp01(sc[0] ?? 0),
          g: clamp01(sc[1] ?? 0),
          b: clamp01(sc[2] ?? 0),
          a: 1,
          hex: null,
        },
        roughness: clamp01(
          typeof sheen.sheenRoughnessFactor === "number"
            ? sheen.sheenRoughnessFactor
            : 0,
        ),
      };
    }
    const specular: Record<string, unknown> | undefined =
      ext.KHR_materials_specular as Record<string, unknown> | undefined;
    if (specular) {
      if (typeof specular.specularFactor === "number")
        material.specularIntensity = clamp01(specular.specularFactor);
      if (specular.specularTexture !== undefined)
        material.specularIntensityTexture = bindTexture(
          matId,
          "specularIntensityTexture",
          specular.specularTexture,
          "linear",
        );
    }
    const anisotropy: Record<string, unknown> | undefined =
      ext.KHR_materials_anisotropy as Record<string, unknown> | undefined;
    if (anisotropy && typeof anisotropy.anisotropyStrength === "number") {
      material.anisotropy = {
        strength: clamp01(anisotropy.anisotropyStrength),
        rotationDeg:
          typeof anisotropy.anisotropyRotation === "number"
            ? (anisotropy.anisotropyRotation * 180) / Math.PI
            : 0,
        texture: bindTexture(
          matId,
          "anisotropy.texture",
          anisotropy.anisotropyTexture,
          "linear",
        ),
      };
    }

    result.set(material.id, material);
  }
  return { materials: result, bakedUvTransforms };
}

function wrapMode(
  code: unknown,
): IAutoMovieTextureReference.ISampler["wrapS"] {
  if (code === 33071) return "clamp";
  if (code === 33648) return "mirror";
  return "repeat";
}

function minFilterMode(
  code: unknown,
): IAutoMovieTextureReference.ISampler["minFilter"] {
  if (code === 9728 || code === 9984) return "nearest";
  if (code === 9729 || code === 9985) return "linear";
  if (code === 9986) return "nearestMipmapLinear";
  return "linearMipmapLinear";
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
