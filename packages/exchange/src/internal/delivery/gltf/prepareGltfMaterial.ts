import {
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRenderMaterial,
  AutoMovieGeometryRenderTexture,
} from "@automovie/geometry";
import type {
  AutoMovieTextureBinding,
  IAutoMovieExportError,
  IAutoMovieExportResource,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { IExportAppearance } from "../admission/IExportAppearance";
import { exportError } from "../admission/exportError";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfImage } from "./IGltfImage";
import type { IGltfMaterialExtensions } from "./IGltfMaterialExtensions";
import type { IGltfPayload } from "./IGltfPayload";
import type { IGltfSampler } from "./IGltfSampler";
import type { IGltfTextureInfo } from "./IGltfTextureInfo";

/**
 * Bind each material once, keeping encoding and source texture orientation explicit.
 *
 * A lobe whose source has no visible effect is omitted rather than required of
 * the recipient: anisotropy at zero strength, sheen with a black tint, and a
 * volume without both positive transmission and thickness. With zero thickness
 * the source and glTF are both thin-walled, so the thickness map and
 * attenuation multiply a zero path. A specular map multiplies the specular
 * strength, so it is omitted at zero strength. An omitted lobe's texture needs no UVs and
 * loads no image. A refused material is reported once and stays refused for
 * every later part that cites it.
 */
export function prepareGltfMaterial(
  asset: IGltfAsset,
  pending: Map<string, (bytes: Uint8Array<ArrayBuffer>) => void>,
  metadata: ReadonlyMap<string, IAutoMovieExportResource>,
  errors: IAutoMovieExportError[],
  extensions: readonly string[],
  table: ReadonlyMap<IAutoMovieModel, IExportAppearance>,
  payloads?: IGltfEvaluation["images"],
): (model: IAutoMovieModel, id: string | null, hasUvs: boolean) => number {
  const materials: Map<IAutoMovieMaterial | null, number> = new Map();
  const images: Map<string, number[]> = new Map();
  const byId: Map<string, number> = new Map();
  const samplers: Map<string, number> = new Map();
  const textures: Map<string, number> = new Map();
  const deferred: Map<number, number[]> = new Map();
  return function bind(
    model: IAutoMovieModel,
    id: string | null,
    hasUvs: boolean,
  ): number {
    const material: IAutoMovieMaterial | null = id === null
      ? null
      : table.get(model)!.materials.get(id)!;
    const volume: boolean = (material?.transmission ??
      0) > 0 &&
      (material?.thickness ??
      0) > 0;
    const directed: boolean = (material?.anisotropy?.strength ?? 0) > 0;
    const shine: AutoMovieTextureBinding | null | undefined =
      material?.specularIntensity === 0
        ? undefined
        : material?.specularIntensityTexture;
    if (!hasUvs && (material?.baseColorTexture || material?.metallicRoughnessTexture
      || material?.emissiveTexture || material?.occlusionTexture || material?.normalTexture
      || (volume && material?.thicknessTexture) || shine || directed))
      return refuse(id, "The selected geometry has no UV coordinates.");
    const cached: number | undefined = materials.get(material);
    if (cached !== undefined) return cached;
    const index: number = convert(model, id, material, volume, directed, shine);
    materials.set(material, index);
    return index;
  };

  function convert(
    model: IAutoMovieModel,
    id: string | null,
    material: IAutoMovieMaterial | null,
    volume: boolean,
    directed: boolean,
    shine: AutoMovieTextureBinding | null | undefined,
  ): number {
    if (material && (material.detailNormalTexture
      || material.subsurfaceRadius || material.procedural || material.wear
      || material.overlays?.length))
      return refuse(id, "Additional surface layers require a separate representation.");
    const before: number = errors.length;
    const lobes: IGltfMaterialExtensions = {};
    if (material?.transmission)
      lobes.KHR_materials_transmission =
        { transmissionFactor: material.transmission };
    if (material?.ior !== undefined && material.ior !== 1.5)
      lobes.KHR_materials_ior = { ior: material.ior };
    if (material?.clearcoat)
      lobes.KHR_materials_clearcoat = { clearcoatFactor: material.clearcoat };
    const specularFactor: number = material?.specularIntensity ?? 1;
    if (specularFactor !== 1 || shine)
      lobes.KHR_materials_specular = {
        specularFactor,
        specularTexture: bindTexture(model, shine, "linear"),
      };
    const sheen: IAutoMovieMaterial.ISheen | undefined = material?.sheen;
    if (sheen && Math.max(sheen.color.r, sheen.color.g, sheen.color.b) > 0)
      lobes.KHR_materials_sheen = {
        sheenColorFactor: [sheen.color.r, sheen.color.g, sheen.color.b], sheenRoughnessFactor: sheen.roughness,
      };
    if (directed) {
      const { strength, rotationDeg, texture } = material!.anisotropy!;
      lobes.KHR_materials_anisotropy = {
        anisotropyStrength: strength, anisotropyRotation: rotationDeg * Math.PI / 180,
        anisotropyTexture: bindTexture(model, texture, "linear"),
      };
    }
    if (volume) {
      const color: IAutoMovieMaterial.IVolumeAttenuation["color"] | undefined = material!.volumeAttenuation?.color;
      if (color && Math.min(color.r, color.g, color.b) === 0)
        return refuse(id, "A fully absorbing channel requires a recipient with the source's zero-path rule.");
      lobes.KHR_materials_volume = {
        thicknessFactor: material!.thickness!,
        thicknessTexture: bindTexture(model, material!.thicknessTexture, "linear"),
        attenuationDistance: material!.volumeAttenuation?.distance,
        attenuationColor: color ? [color.r, color.g, color.b] : undefined,
      };
    }
    const required: string[] = Object.keys(lobes);
    for (const name of required) {
      if (!extensions.includes(name))
        refuse(id, `The recipient does not support ${name}.`);
      else asset.required.add(name);
    }
    const { baseColor, metallic, roughness } = material ??
      AutoMovieGeometryRenderMaterial.defaultMaterial();
    const opacity: number = material?.opacity ?? 1;
    const mode: string = material
      ? AutoMovieGeometryRenderMaterial.alphaMode(material)
      : "opaque";
    const emission: IAutoMovieMaterial["emissive"] = material?.emissive ?? null;
    const normal: IGltfTextureInfo | undefined = bindTexture(
      model,
      material?.normalTexture,
      "linear",
    );
    const occlusion: IGltfTextureInfo | undefined = bindTexture(
      model,
      material?.occlusionTexture,
      "linear",
    );
    const emissive: IGltfTextureInfo | undefined = bindTexture(
      model,
      material?.emissiveTexture,
      "srgb",
    );
    const baseColorTexture: IGltfTextureInfo | undefined = bindTexture(
      model,
      material?.baseColorTexture,
      "srgb",
    );
    const metallicRoughnessTexture: IGltfTextureInfo | undefined = bindTexture(
      model,
      material?.metallicRoughnessTexture,
      "linear",
    );
    if (errors.length !== before) return -1;
    const index: number = asset.materials.length;
    asset.materials.push({
      extensions: required.length > 0 ? lobes : undefined,
      pbrMetallicRoughness: {
        baseColorFactor: [baseColor.r, baseColor.g, baseColor.b, opacity],
        metallicFactor: metallic,
        roughnessFactor: roughness,
        baseColorTexture,
        metallicRoughnessTexture,
      },
      alphaMode: mode === "mask"
        ? "MASK"
        : mode === "blend"
          ? "BLEND"
          : "OPAQUE",
      alphaCutoff: mode === "mask" ? (material?.alphaCutoff ?? 0.5) : undefined,
      doubleSided: material?.doubleSided,
      emissiveFactor: emission
        ? [emission.r, emission.g, emission.b]
        : emissive
          ? [1, 1, 1]
          : undefined,
      emissiveTexture: emissive,
      normalTexture: normal
        ? { ...normal, scale: material?.normalScale }
        : undefined,
      occlusionTexture: occlusion
        ? { ...occlusion, strength: material?.occlusionStrength }
        : undefined,
    });
    return index;
  }

  function bindTexture(
    model: IAutoMovieModel,
    input: AutoMovieTextureBinding | null | undefined,
    space: "linear" | "srgb",
  ): IGltfTextureInfo | undefined {
    if (input === undefined || input === null) return undefined;
    const binding: IAutoMovieTextureReference = AutoMovieGeometryRenderTexture.normalizeBinding(
      input,
      space,
    );
    const { asset: id, transform, sampler } = binding;
    if (binding.texCoord !== 0 || binding.colorSpace !== space) {
      refuse(
        id,
        "The binding requires UV0 and the color space of its glTF slot.",
      );
      return undefined;
    }
    if (
      transform &&
      (transform.rotationDeg !== 0 ||
      !extensions.includes("KHR_texture_transform"))
    ) {
      refuse(
        id,
        "This mapping requires a supported axis-aligned KHR_texture_transform.",
      );
      return undefined;
    }
    if (transform) {
      const x: number = Math.fround(transform.scale.x);
      const y: number = Math.fround(transform.scale.y);
      // Detect binary32 conversion overflow or collapse in UV scale/offset.
      if (x === 0 || y === 0 || Math.abs(x) === Infinity || Math.abs(y) === Infinity
        || Math.abs(Math.fround(transform.offset.x)) === Infinity
        || Math.abs(Math.fround(transform.offset.y)) === Infinity) {
        refuse(
          id,
          "The UV transform collapses or overflows at shader precision.",
        );
        return undefined;
      }
    }
    const source: number = bindImage(model, id);
    if (source === -1) return undefined;
    const filter: NonNullable<IAutoMovieTextureReference["sampler"]>["minFilter"] | undefined = sampler?.minFilter;
    const state: IGltfSampler = {
      wrapS: wrap(sampler?.wrapS),
      wrapT: wrap(sampler?.wrapT),
      magFilter: sampler?.magFilter === "nearest" ? 9728 : 9729,
      minFilter: filter === "nearest"
        ? 9728
        : filter === "linear"
          ? 9729
          : filter === "nearestMipmapLinear"
            ? 9986
            : 9987,
    };
    // Three r187 caches textures by source and sampler, then assigns sRGB
    // on the shared texture. Split identical filters across decode spaces.
    const key: string = `${state.wrapS}:${state.wrapT}:${state.magFilter}:${state.minFilter}:${space}`;
    let sampling: number | undefined = samplers.get(key);
    if (sampling === undefined) {
      sampling = asset.samplers.length;
      samplers.set(key, sampling);
      asset.samplers.push(state);
    }
    const pair: string = `${source}/${sampling}`;
    let index: number | undefined = textures.get(pair);
    if (index === undefined) {
      index = asset.textures.length;
      textures.set(pair, index);
      asset.textures.push({ source, sampler: sampling });
      if (source < 0) deferred.get(source)!.push(index);
    }
    if (!transform) return { index };
    asset.required.add("KHR_texture_transform");
    return {
      index,
      extensions: {
        KHR_texture_transform: {
          offset: [transform.offset.x, transform.offset.y],
          scale: [transform.scale.x, transform.scale.y],
        },
      },
    };
  }

  function wrap(
    mode: IAutoMovieTextureReference.ISampler["wrapS"] | undefined,
  ): IGltfSampler["wrapS"] {
    return mode === "repeat" ? 10497 : mode === "mirror" ? 33648 : 33071;
  }

  function bindImage(model: IAutoMovieModel, id: string): number {
    const previous: number | undefined = byId.get(id);
    if (previous !== undefined) return previous;
    const embedded: IAutoMovieImage | undefined = table.get(model)!.images.get(
      id,
    );
    const record: IAutoMovieExportResource | undefined = metadata.get(id);
    const mimeType: string | undefined = embedded?.mimeType ?? record?.mimeType;
    if (mimeType !== "image/png" && mimeType !== "image/jpeg")
      return refuse(id, "The image encoding is not supported by core glTF.");
    const texture: IAutoMovieExportResource.ITexture | undefined = record?.texture;
    if (!embedded && (texture?.row !== "first" || texture.premultiplied))
      return refuse(id, "The decoded image needs explicit orientation or alpha conversion.");
    if (!embedded) {
      // Keep pending image handles disjoint from resolved indices and refusal.
      const handle: number = -2 - pending.size;
      const bindings: number[] = [];
      deferred.set(handle, bindings);
      byId.set(id, handle);
      pending.set(id, (bytes: Uint8Array<ArrayBuffer>): void => {
        const index: number = storeImage(id, mimeType, bytes, record!.digest);
        for (const binding of bindings) asset.textures[binding]!.source = index;
        deferred.delete(handle);
      });
      return handle;
    }
    const cached: IGltfPayload | undefined = payloads?.get(embedded);
    if (cached) return storeImage(id, mimeType, cached.bytes, cached.digest);
    let decoded: string;
    try {
      decoded = atob(embedded.data);
    } catch (error) {
      if (
        !(error instanceof DOMException &&
        error.name === "InvalidCharacterError")
      )
        throw error;
      return refuse(id, "The embedded image is not valid base64.");
    }
    const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(decoded.length);
    for (let i: number = 0; i < decoded.length; ++i)
      bytes[i] = decoded.charCodeAt(i);
    const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
    payloads?.set(embedded, { bytes, digest });
    return storeImage(id, mimeType, bytes, digest);
  }

  function storeImage(
    id: string, mimeType: IGltfImage["mimeType"], bytes: Uint8Array<ArrayBuffer>, digest: string,
  ): number {
    if (
      AutoMovieGeometryModelValidationOperations.readImageFacts(bytes)?.mediaType !==
      mimeType
    )
      return refuse(id, "The image header does not match its declared media type.");
    const candidates: number[] = images.get(digest) ?? [];
    for (const index of candidates) {
      const image: IGltfImage = asset.images[index]!;
      if (image.mimeType !== mimeType || image.bytes.length !== bytes.length)
        continue;
      let i: number = 0;
      if (image.bytes !== bytes)
        while (i < bytes.length && image.bytes[i] === bytes[i]) ++i;
      if (image.bytes === bytes || i === bytes.length) {
        byId.set(id, index);
        return index;
      }
    }
    const index: number = asset.images.length;
    asset.images.push({ bytes, mimeType });
    candidates.push(index);
    images.set(digest, candidates);
    byId.set(id, index);
    return index;
  }

  function refuse(id: string | null, reason: string): number {
    errors.push(
      exportError(
        "binding",
        "material",
        id,
        "A portable surface binding",
        reason,
        "Resolve this binding before delivery.",
      ),
    );
    return -1;
  }
}
