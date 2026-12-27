import {
  AutoMovieGeometryModelValidationOperations,
  AutoMovieGeometryPicture,
  AutoMovieGeometryRenderMaterial,
  AutoMovieGeometryRenderTexture,
} from "@automovie/geometry";
import type {
  AutoMovieTextureBinding,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportResource,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieTextureReference,
} from "@automovie/interface";

import type { IExportAppearance } from "../admission/IExportAppearance";
import { exportError } from "../admission/exportError";
import { reportExportFields } from "../admission/reportExportFields";
import { GLTF_FILTERS } from "./GLTF_FILTERS";
import { GLTF_FLOAT } from "./GLTF_FLOAT";
import { GLTF_WRAPS } from "./GLTF_WRAPS";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfImage } from "./IGltfImage";
import type { IGltfMaterial } from "./IGltfMaterial";
import type { IGltfMaterialExtensions } from "./IGltfMaterialExtensions";
import type { IGltfPayload } from "./IGltfPayload";
import type { IGltfReading } from "./IGltfReading";
import type { IGltfSampler } from "./IGltfSampler";
import type { IGltfSurface } from "./IGltfSurface";
import type { IGltfTextureInfo } from "./IGltfTextureInfo";
import type { IGltfTextureTransform } from "./IGltfTextureTransform";
import type { IGltfUvBinding } from "./IGltfUvBinding";
import type { IGltfUvMap } from "./IGltfUvMap";
import { MATERIAL_FIELDS } from "./MATERIAL_FIELDS";
import { readGltfUvMap } from "./readGltfUvMap";
import { splitGltfUvMap } from "./splitGltfUvMap";
import { withoutGltfTextures } from "./withoutGltfTextures";

/**
 * Bind each material once, keeping encoding and source texture orientation explicit.
 *
 * A lobe whose source has no visible effect is omitted rather than required of
 * the recipient: anisotropy at zero strength, sheen with a black tint, and a
 * volume without both positive transmission and thickness. With zero thickness
 * the source and glTF are both thin-walled, so the thickness map and
 * attenuation multiply a zero path. A specular map multiplies the specular
 * strength, so it is omitted at zero strength. An omitted lobe's texture needs no UVs and
 * loads no image.
 *
 * A member that glTF or the recipient cannot hold is reported and the rest of the
 * material is written. A texture whose mapping the recipient cannot apply gets a
 * coordinate set of its own with the mapping applied. A texture whose picture cannot be
 * used, or whose coordinate set the mesh lacks, is left out and told once.
 *
 * @param outcomes Decisions of the whole delivery, from which a picture that never
 *   arrives takes its own back.
 * @returns A function that writes the material for a mesh with the given sets. It asks
 *   whether the mesh is closed only for a material with a volume, which an open one
 *   gets without.
 */
export function prepareGltfMaterial(
  asset: IGltfAsset,
  pending: Map<string, (bytes: Uint8Array<ArrayBuffer> | null) => void>,
  outcomes: IAutoMovieExportOutcome[],
  metadata: ReadonlyMap<string, IAutoMovieExportResource>,
  errors: IAutoMovieExportError[],
  extensions: readonly string[],
  table: ReadonlyMap<IAutoMovieModel, IExportAppearance>,
  file: string,
  payloads?: IGltfEvaluation["images"],
  samplerColorSpaces: IAutoMovieExportOptions.ITarget["samplerColorSpaces"] = "one",
): (
  model: IAutoMovieModel,
  id: string | null,
  uvs: Pick<ReadonlySet<number>, "has">,
  closed: () => boolean,
) => IGltfSurface {
  /** The place of a picture that cannot be used. */
  const unusable: -1 = -1;
  /** The forms of a material by what a mesh keeps out of it. */
  const materials: Map<IAutoMovieMaterial | null, Map<string, IGltfSurface>> =
    new Map();
  const images: Map<string, number[]> = new Map();
  /** An embedded picture belongs to its model, an external one to its ID. */
  const byId: Map<string | IAutoMovieImage, number> = new Map();
  const samplers: Map<string, number[]> = new Map();
  const spaces: Map<string, "linear" | "srgb"> = new Map();
  const contents: Map<number, string> = new Map();
  const textures: Map<string, number> = new Map();
  const deferred: Map<number, number[]> = new Map();
  /** Materials that glow by their texture alone. */
  const glowing: Set<number> = new Set();
  const told: Set<string> = new Set();
  return function bind(
    model: IAutoMovieModel,
    id: string | null,
    uvs: Pick<ReadonlySet<number>, "has">,
    closed: () => boolean,
  ): IGltfSurface {
    // The admission has told a material that the model does not have.
    const material: IAutoMovieMaterial | null = id === null
      ? null
      : (table.get(model)!.materials.get(id) ?? null);
    const lacking: Set<number> = new Set(
      material === null
        ? []
        : AutoMovieGeometryModelValidationOperations.materialTextureSlots(material)
            .map(({ reference }): number => reference.texCoord)
            .concat(material.anisotropy ? [0] : [])
            .filter((set: number): boolean => !uvs.has(set)),
    );
    const open: boolean = !!material?.transmission && !!material.thickness &&
      extensions.includes("KHR_materials_volume") && extensions.includes("KHR_materials_transmission") &&
      !closed();
    let forms: Map<string, IGltfSurface> | undefined = materials.get(material);
    if (forms === undefined) {
      forms = new Map();
      materials.set(material, forms);
    }
    const key: string = `${[...lacking].sort((a: number, b: number): number => a - b).join()}/${open}`;
    let surface: IGltfSurface | undefined = forms.get(key);
    if (surface === undefined) {
      surface = convert(model, material, lacking, open);
      forms.set(key, surface);
    }
    return surface;
  };

  function convert(
    model: IAutoMovieModel,
    material: IAutoMovieMaterial | null,
    lacking: ReadonlySet<number>,
    open: boolean,
  ): IGltfSurface {
    const readings: IGltfReading[] = [];
    const outcomes: IAutoMovieExportOutcome[] = [];
    const lobes: IGltfMaterialExtensions = {};
    // Without a normal map the detail map is the normal map.
    const alone: boolean =
      !material?.normalTexture && !!material?.detailNormalTexture;
    const relief: AutoMovieTextureBinding | null | undefined = alone
      ? material?.detailNormalTexture
      : material?.normalTexture;
    if (material)
      outcomes.push(
        ...reportExportFields<IAutoMovieMaterial>(
          alone ? { ...material, detailNormalTexture: null } : material,
          MATERIAL_FIELDS,
          [],
        ),
      );
    if (
      material?.transmission &&
      carries(["KHR_materials_transmission"], ["transmission"])
    )
      lobes.KHR_materials_transmission = {
        transmissionFactor: material.transmission,
      };
    // The neutral index of the extension.
    if (
      material?.ior !== undefined &&
      material.ior !== 1.5 &&
      carries(["KHR_materials_ior"], ["ior"])
    )
      lobes.KHR_materials_ior = { ior: material.ior };
    if (
      material?.clearcoat &&
      carries(
        ["KHR_materials_clearcoat"],
        ["clearcoat", "clearcoatRoughness"],
      )
    )
      lobes.KHR_materials_clearcoat = {
        clearcoatFactor: material.clearcoat,
        clearcoatRoughnessFactor: material.clearcoatRoughness,
      };
    const specularFactor: number = material?.specularIntensity ?? 1;
    const shine: AutoMovieTextureBinding | null | undefined =
      specularFactor === 0 ? undefined : material?.specularIntensityTexture;
    if (
      (specularFactor !== 1 || shine) &&
      carries(
        ["KHR_materials_specular"],
        ["specularIntensity", "specularIntensityTexture"],
      )
    )
      lobes.KHR_materials_specular = {
        specularFactor,
        specularTexture: bindTexture(
          ["specularIntensityTexture"],
          shine,
          "linear",
        ),
      };
    const sheen: IAutoMovieMaterial.ISheen | undefined = material?.sheen;
    if (
      sheen &&
      Math.max(sheen.color.r, sheen.color.g, sheen.color.b) > 0 &&
      carries(["KHR_materials_sheen"], ["sheen"])
    )
      lobes.KHR_materials_sheen = {
        sheenColorFactor: [sheen.color.r, sheen.color.g, sheen.color.b],
        sheenRoughnessFactor: sheen.roughness,
      };
    if (
      material?.anisotropy &&
      material.anisotropy.strength > 0 &&
      carries(["KHR_materials_anisotropy"], ["anisotropy"]) &&
      covers(0)
    ) {
      const { strength, rotationDeg, texture } = material.anisotropy;
      // Beside fibres the direction is that of the fibres, and their highlight runs across them.
      const across: number = material.fibre ? 90 : 0;
      lobes.KHR_materials_anisotropy = {
        anisotropyStrength: strength,
        anisotropyRotation: ((rotationDeg + across) * Math.PI) / 180,
        anisotropyTexture: bindTexture(
          ["anisotropy", "texture"],
          texture,
          "linear",
        ),
      };
    }
    if (
      material?.transmission &&
      material.thickness &&
      !open &&
      carries(
        ["KHR_materials_volume", "KHR_materials_transmission"],
        ["thickness", "thicknessTexture", "volumeAttenuation"],
      )
    )
      lobes.KHR_materials_volume = {
        thicknessFactor: material.thickness,
        thicknessTexture: bindTexture(
          ["thicknessTexture"],
          material.thicknessTexture,
          "linear",
        ),
        attenuationDistance: material.volumeAttenuation?.distance,
        attenuationColor:
          material.volumeAttenuation &&
          absorb(material.volumeAttenuation.color),
      };
    const required: string[] = Object.keys(lobes);
    for (const name of required) asset.required.add(name);
    const { baseColor, metallic, roughness } = material ??
      AutoMovieGeometryRenderMaterial.defaultMaterial();
    const opacity: number = material?.opacity ?? 1;
    const mode: string = material
      ? AutoMovieGeometryRenderMaterial.alphaMode(material)
      : "opaque";
    const emission: IAutoMovieMaterial["emissive"] = material?.emissive ?? null;
    const normal: IGltfTextureInfo | undefined = bindTexture(
      alone ? ["detailNormalTexture"] : ["normalTexture"],
      relief,
      "linear",
    );
    const occlusion: IGltfTextureInfo | undefined = bindTexture(
      ["occlusionTexture"],
      material?.occlusionTexture,
      "linear",
    );
    const emissive: IGltfTextureInfo | undefined = bindTexture(
      ["emissiveTexture"],
      material?.emissiveTexture,
      "srgb",
    );
    const baseColorTexture: IGltfTextureInfo | undefined = bindTexture(
      ["baseColorTexture"],
      material?.baseColorTexture,
      "srgb",
    );
    const metallicRoughnessTexture: IGltfTextureInfo | undefined = bindTexture(
      ["metallicRoughnessTexture"],
      material?.metallicRoughnessTexture,
      "linear",
    );
    const coordinates: IGltfUvBinding[] = numberCoordinates(readings);
    const index: number = asset.materials.length;
    if (emissive && !emission) glowing.add(index);
    asset.materials.push({
      name: material === null ? undefined : asset.name("material", material.id),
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
        ? {
            ...normal,
            scale: alone ? material?.detailNormalScale : material?.normalScale,
          }
        : undefined,
      occlusionTexture: occlusion
        ? { ...occlusion, strength: material?.occlusionStrength }
        : undefined,
    });
    return {
      index,
      coordinates,
      outcomes,
      frame: relief && normal
        ? {
            set: typeof relief === "string" ? 0 : relief.texCoord,
            map: readMap(relief),
          }
        : lobes.KHR_materials_anisotropy
          ? { set: 0, map: null }
          : null,
    };

    /** Whether the mesh has a coordinate set. If not, tells it once for the material. */
    function covers(set: number): boolean {
      if (!lacking.has(set)) return true;
      refuse(
        material!.id,
        `The selected geometry lacks UV set ${set}. What reads it is left out.`,
      );
      return false;
    }

    /** Whether the recipient reads the extensions. If not, reports each member in use. */
    function carries(
      names: readonly (keyof IGltfMaterialExtensions)[],
      members: readonly (keyof IAutoMovieMaterial)[],
    ): boolean {
      const missing: string | undefined = names.find(
        (name: string): boolean => !extensions.includes(name),
      );
      if (missing === undefined) return true;
      for (const member of members)
        if (material![member] !== undefined && material![member] !== null)
          outcomes.push({
            source: [member],
            feature: "material",
            status: "unsupported",
            destination: null,
            evidence: [
              {
                type: "unknown",
                metric: null,
                reason: `The recipient does not support ${missing}.`,
              },
            ],
          });
      return false;
    }

    /**
     * Attenuation color without a channel of zero, for which the extension's law
     * has no value at zero depth.
     *
     * @reference [glTF](https://github.com/KhronosGroup/glTF): KHR_materials_volume attenuation law
     */
    function absorb(color: IAutoMovieMaterial["baseColor"]): number[] {
      // The smallest normal binary32 number survives every reader.
      const least: number = GLTF_FLOAT.smallest;
      if (Math.min(color.r, color.g, color.b) < least)
        outcomes.push({
          source: ["volumeAttenuation"],
          feature: "material",
          status: "approximated",
          destination: {
            file,
            pointer: `/materials/${asset.materials.length}`,
          },
          evidence: [
            {
              type: "unknown",
              metric: null,
              reason:
                "A channel that absorbs all light is written as 2^-126, so parts far thinner than the attenuation distance let some of it through.",
            },
          ],
        });
      return [color.r, color.g, color.b].map((channel: number): number =>
        Math.max(channel, least),
      );
    }

    function bindTexture(
      member: readonly string[],
      input: AutoMovieTextureBinding | null | undefined,
      space: "linear" | "srgb",
    ): IGltfTextureInfo | undefined {
      if (input === undefined || input === null) return undefined;
      const binding: IAutoMovieTextureReference =
        AutoMovieGeometryRenderTexture.normalizeBinding(input, space);
      if (!covers(binding.texCoord)) return undefined;
      if (binding.colorSpace !== space)
        refuse(
          binding.asset,
          `The binding requires the color space of its glTF slot. A recipient reads the picture as ${space}.`,
        );
      const map: IGltfUvMap | null = readMap(binding);
      const written: IGltfTextureTransform | null =
        map && extensions.includes("KHR_texture_transform")
          ? splitGltfUvMap(map)
          : null;
      const baked: boolean = map !== null && written === null;
      const index: number | undefined = sample(model, binding, space);
      if (index === undefined) return undefined;
      if (written) asset.required.add("KHR_texture_transform");
      outcomes.push({
        source: member,
        feature: "texture",
        status: baked ? "baked" : "preserved",
        destination: { file, pointer: `/textures/${index}` },
        evidence: [
          {
            type: "unknown",
            metric: null,
            reason: baked
              ? "The mapping is applied to a coordinate set of its own."
              : "No recipient measurement at this stage.",
          },
        ],
      });
      const texture: IGltfReading["texture"] = {
        index,
        texCoord: undefined,
        extensions: written ? { KHR_texture_transform: written } : undefined,
      };
      readings.push({
        texture,
        binding: { set: binding.texCoord, map: baked ? map : null },
      });
      return texture;
    }
  }

  /**
   * Number the coordinates that the textures of one material read. A file numbers its
   * sets without a gap, so a set that no texture reads takes no number here.
   */
  function numberCoordinates(
    readings: readonly IGltfReading[],
  ): IGltfUvBinding[] {
    const coordinates: IGltfUvBinding[] = [];
    const numbers: Map<string, number> = new Map();
    const ordered: IGltfReading[] = [...readings].sort(
      ({ binding: a }: IGltfReading, { binding: b }: IGltfReading): number =>
        Number(a.map !== null) - Number(b.map !== null) || a.set - b.set,
    );
    for (const { texture, binding } of ordered) {
      const key: string = JSON.stringify([binding.set, binding.map]);
      let number: number | undefined = numbers.get(key);
      if (number === undefined) {
        number = coordinates.push(binding) - 1;
        numbers.set(key, number);
      }
      if (number > 0) texture.texCoord = number;
    }
    return coordinates;
  }

  function readMap(input: AutoMovieTextureBinding): IGltfUvMap | null {
    return typeof input === "string" || !input.transform
      ? null
      : readGltfUvMap(input.transform);
  }

  /** The texture entry of a picture with its filter, or nothing for an unusable picture. */
  function sample(
    model: IAutoMovieModel,
    { asset: id, sampler }: IAutoMovieTextureReference,
    space: "linear" | "srgb",
  ): number | undefined {
    const source: number = bindImage(model, id);
    if (source === unusable) return undefined;
    const state: IGltfSampler = {
      wrapS: GLTF_WRAPS[sampler?.wrapS ?? "clamp"],
      wrapT: GLTF_WRAPS[sampler?.wrapT ?? "clamp"],
      magFilter: GLTF_FILTERS.mag[sampler?.magFilter ?? "linear"],
      minFilter: GLTF_FILTERS.min[sampler?.minFilter ?? "linearMipmapLinear"],
    };
    const key: string = `${state.wrapS}:${state.wrapT}:${state.magFilter}:${state.minFilter}`;
    let equal: number[] | undefined = samplers.get(key);
    if (equal === undefined) {
      equal = [];
      samplers.set(key, equal);
    }
    // A recipient may keep one texture for a picture with its sampler, and a texture has
    // one color space. Only a picture that is read in both spaces with one filter then
    // gets a second sampler.
    const content: string = contents.get(source)!;
    let sampling: number | undefined = equal.find(
      (index: number): boolean =>
        samplerColorSpaces === "any" ||
        (spaces.get(`${content}/${index}`) ?? space) === space,
    );
    if (sampling === undefined) {
      sampling = asset.samplers.push(state) - 1;
      equal.push(sampling);
    }
    spaces.set(`${content}/${sampling}`, space);
    const pair: string = `${source}/${sampling}`;
    let index: number | undefined = textures.get(pair);
    if (index === undefined) {
      index = asset.textures.length;
      textures.set(pair, index);
      asset.textures.push({ source, sampler: sampling });
      if (source < 0) deferred.get(source)!.push(index);
    }
    return index;
  }

  function bindImage(model: IAutoMovieModel, id: string): number {
    const appearance: IExportAppearance = table.get(model)!;
    const raw = appearance.imageBytes?.get(id);
    if (raw) {
      const previous: number | undefined = byId.get(
        raw as unknown as IAutoMovieImage,
      );
      if (previous !== undefined) return previous;
      const index: number =
        raw.mimeType !== "image/png" && raw.mimeType !== "image/jpeg"
          ? refuse(id, "The image encoding is not supported by core glTF.")
          : storeImage(
              id,
              raw.mimeType,
              raw.bytes,
              AutoMovieGeometryPicture.digestAutoMovieBytes(raw.bytes),
            );
      byId.set(raw as unknown as IAutoMovieImage, index);
      return index;
    }
    const embedded: IAutoMovieImage | undefined = appearance.images.get(id);
    const key: string | IAutoMovieImage = embedded ?? id;
    const previous: number | undefined = byId.get(key);
    if (previous !== undefined) return previous;
    const index: number = loadImage(id, embedded);
    byId.set(key, index);
    return index;
  }

  function loadImage(
    id: string,
    embedded: IAutoMovieImage | undefined,
  ): number {
    const record: IAutoMovieExportResource | undefined = metadata.get(id);
    // The admission has told a resource that may not be delivered.
    if (!embedded && !record) return unusable;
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
      contents.set(handle, record!.digest);
      pending.set(id, (bytes: Uint8Array<ArrayBuffer> | null): void => {
        const index: number = bytes === null ? unusable : storeImage(id, mimeType, bytes, record!.digest);
        if (index === unusable) drop(bindings);
        else for (const binding of bindings)
          asset.textures[binding]!.source = index;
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
      if (image.bytes === bytes || i === bytes.length) return index;
    }
    const index: number = asset.images.length;
    asset.images.push({ bytes, mimeType });
    candidates.push(index);
    images.set(digest, candidates);
    contents.set(index, digest);
    return index;
  }

  /**
   * Take textures out of the materials after their picture failed to arrive. Their
   * entries stay without a picture, which nothing reads, so no other number moves.
   */
  function drop(indices: readonly number[]): void {
    for (const index of indices) {
      delete asset.textures[index]!.source;
      const pointer: string = `/textures/${index}`;
      for (let i: number = outcomes.length - 1; i >= 0; --i)
        if (outcomes[i]!.destination?.pointer === pointer)
          outcomes.splice(i, 1);
    }
    for (const [index, material] of asset.materials.entries()) {
      const dark: boolean = glowing.has(index) && material.emissiveTexture !== undefined &&
        indices.includes(material.emissiveTexture.index);
      asset.materials[index] = {
        ...withoutGltfTextures(material, indices),
        ...(dark ? { emissiveFactor: undefined } : {}),
        pbrMetallicRoughness: withoutGltfTextures(material.pbrMetallicRoughness, indices),
        extensions: material.extensions && Object.fromEntries(
          Object.entries(material.extensions).map((
            [name, lobe],
          ): [string, object] => [name, withoutGltfTextures(lobe, indices)]),
        ) as IGltfMaterial["extensions"],
      };
    }
  }

  function refuse(id: string | null, reason: string): -1 {
    const key: string = JSON.stringify([id, reason]);
    if (told.has(key)) return unusable;
    told.add(key);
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
    return unusable;
  }
}
