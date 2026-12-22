import { AutoMovieGeometryPicture } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieExportError,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { checkGltfFiles } from "../../../internal/test/export/checkGltfFiles";
import { createExportModel } from "../../../internal/test/export/createExportModel";
import type { IExportAppearance } from "../admission/IExportAppearance";
import type { IGltfImage } from "./IGltfImage";
import type { IGltfMaterial } from "./IGltfMaterial";
import type { IGltfSampler } from "./IGltfSampler";
import type { IGltfTextureInfo } from "./IGltfTextureInfo";
import type { IGltfAsset } from "./IGltfAsset";
import { prepareGltfMaterial } from "./prepareGltfMaterial";

interface ISurface {
  asset: IGltfAsset;
  errors: IAutoMovieExportError[];
  bind: ReturnType<typeof prepareGltfMaterial>;
}

function surface(models: IAutoMovieModel[], extensions: string[] = []): ISurface {
  const asset: IGltfAsset = {
    buffer: { length: 0, limit: 65536, views: [], streams: [], accessors: [] },
    roots: [], nodes: [], meshes: [], materials: [], images: [], cameras: [], lights: [],
    skins: [], animations: [], textures: [], samplers: [], required: new Set(),
  };
  const errors: IAutoMovieExportError[] = [];
  const table: Map<IAutoMovieModel, IExportAppearance> = new Map();
  for (const model of models)
    table.set(model, {
      materials: new Map(model.materials.map((entry: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [entry.id, entry])),
      images: new Map(model.images?.map((entry: IAutoMovieImage): [string, IAutoMovieImage] => [entry.id, entry])),
    });
  return { asset, errors, bind: prepareGltfMaterial(asset, new Map(), new Map(), errors, extensions, table) };
}

/** The asset as a standalone document, so an independent reader sees only emitted JSON and images. */
interface ISurfaceDocument {
  asset: Record<"version", string>;
  extensionsUsed?: string[];
  extensionsRequired?: string[];
  materials: IGltfMaterial[];
  textures?: IGltfAsset["textures"];
  samplers?: IGltfSampler[];
  images?: Record<"uri", string>[];
}

async function validate(asset: IGltfAsset): Promise<void> {
  const required: string[] = [...asset.required];
  const document: ISurfaceDocument = {
    asset: { version: "2.0" },
    extensionsUsed: required.length > 0 ? required : undefined,
    extensionsRequired: required.length > 0 ? required : undefined,
    materials: asset.materials,
    textures: asset.textures.length > 0 ? asset.textures : undefined,
    samplers: asset.samplers.length > 0 ? asset.samplers : undefined,
    images: asset.images.length > 0
      ? asset.images.map((image: IGltfImage): Record<"uri", string> => ({
        uri: `data:${image.mimeType};base64,${Buffer.from(image.bytes).toString("base64")}`,
      }))
      : undefined,
  };
  await checkGltfFiles([{
    name: "scene.gltf", mimeType: "model/gltf+json", bytes: new TextEncoder().encode(JSON.stringify(document)),
  }]);
}

function tiled(): IAutoMovieModel {
  const model: IAutoMovieModel = createExportModel();
  model.images = [{
    id: "tile", mimeType: "image/png",
    data: AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: 1, height: 1, channels: 4, pixels: Uint8Array.of(225, 0, 40, 255),
    }),
  }];
  return model;
}

function mapped(transform: IAutoMovieTextureReference.ITransform): IAutoMovieModel {
  const model: IAutoMovieModel = tiled();
  model.materials[0]!.baseColorTexture = {
    asset: "tile", texCoord: 0, colorSpace: "srgb", transform,
    sampler: { wrapS: "mirror", wrapT: "repeat", minFilter: "nearestMipmapLinear", magFilter: "nearest" },
  };
  return model;
}

test("mirrored UVs keep scale before translation and require the mapping extension", (): void => {
  const model: IAutoMovieModel = mapped({ offset: { x: 0.5, y: 0.25 }, scale: { x: -2, y: 3 }, rotationDeg: 0 });
  const { asset, bind, errors }: ISurface = surface([model], ["KHR_texture_transform"]);
  const index: number = bind(model, "mat-1", true);
  assert.equal(errors.length, 0);
  const texture: IGltfTextureInfo = asset.materials[index]!.pbrMetallicRoughness.baseColorTexture!;
  const transform: NonNullable<IGltfTextureInfo["extensions"]>["KHR_texture_transform"] = texture.extensions!.KHR_texture_transform;
  assert.ok(asset.required.has("KHR_texture_transform"));
  // The offsets, probe and products are exact binary fractions.
  assert.equal(transform.offset[0]! + transform.scale[0]! * 0.25, 0);
  assert.equal(transform.offset[1]! + transform.scale[1]! * 0.25, 1);
  const sampler: IGltfSampler = asset.samplers[asset.textures[texture.index]!.sampler]!;
  assert.deepEqual(sampler, { wrapS: 33648, wrapT: 10497, minFilter: 9986, magFilter: 9728 });
  assert.equal(bind(model, "mat-1", false), -1);
  assert.match(errors[0]!.reason, /UV/u);
});

interface IMappingCase {
  extensions: string[];
  rotation: number;
  scale: number;
}

test.each([
  { extensions: [], rotation: 0, scale: 1 },
  { extensions: ["KHR_texture_transform"], rotation: 90, scale: 2 },
  { extensions: ["KHR_texture_transform"], rotation: 0, scale: Number.MIN_VALUE },
  { extensions: ["KHR_texture_transform"], rotation: 0, scale: Number.MAX_VALUE },
])("rejects an unsupported or collapsed transform %# before image work", ({ extensions, rotation, scale }: IMappingCase): void => {
  const model: IAutoMovieModel = mapped({ offset: { x: 1, y: 0 }, scale: { x: scale, y: 1 }, rotationDeg: rotation });
  const { asset, bind, errors }: ISurface = surface([model], extensions);
  assert.equal(bind(model, "mat-1", true), -1);
  assert.equal(asset.materials.length, 0);
  assert.equal(errors.length, 1);
  assert.equal(errors[0]!.value, "tile");
  assert.equal(asset.images.length, 0);
  assert.equal(asset.textures.length, 0);
});

test("reports malformed embedded data instead of throwing from the host decoder", (): void => {
  const model: IAutoMovieModel = mapped({ offset: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, rotationDeg: 0 });
  model.images![0]!.data = "%";
  const { asset, bind, errors }: ISurface = surface([model], ["KHR_texture_transform"]);
  assert.equal(bind(model, "mat-1", true), -1);
  assert.equal(errors[0]!.kind, "binding");
  assert.equal(errors[0]!.value, "tile");
  assert.equal(asset.images.length, 0);
});

test("reuses admitted material IDs across models, reverse and repeated uses", (): void => {
  const model: IAutoMovieModel = createExportModel();
  const base: IAutoMovieMaterial = model.materials[0]!;
  let reads: number = 0;
  model.materials = Array.from({ length: 128 }, (_: unknown, i: number): IAutoMovieMaterial => ({
    ...base, metallic: i / 128,
    get id(): string { ++reads; return String(i); },
  }));
  const other: IAutoMovieModel = createExportModel();
  other.id = "other";
  other.materials[0]!.id = "0";
  other.materials[0]!.metallic = 1;
  const { bind, asset, errors }: ISurface = surface([model, other]);
  reads = 0;
  for (const id of [0, 95, 31, 95, 31, 0]) {
    const index: number = bind(model, String(id), false);
    assert.equal(asset.materials[index]!.pbrMetallicRoughness.metallicFactor, id / 128);
  }
  const index: number = bind(other, "0", false);
  assert.equal(asset.materials[index]!.pbrMetallicRoughness.metallicFactor, 1);
  assert.equal(errors.length, 0);
  assert.equal(asset.materials.length, 4);
  assert.equal(reads, 0);
});

interface ICoverageCase {
  mode: IAutoMovieMaterial["alphaMode"];
  opacity: number;
  cutoff: number | undefined;
  alphaMode: IGltfMaterial["alphaMode"];
  alphaCutoff: number | undefined;
}

// Expectations follow the source contract: lower opacity alone selects
// blending, and an omitted mask cutoff is one half.
test.each<ICoverageCase>([
  { mode: undefined, opacity: 1, cutoff: undefined, alphaMode: "OPAQUE", alphaCutoff: undefined },
  { mode: undefined, opacity: 0.5, cutoff: undefined, alphaMode: "BLEND", alphaCutoff: undefined },
  { mode: "mask", opacity: 0.5, cutoff: undefined, alphaMode: "MASK", alphaCutoff: 0.5 },
  { mode: "mask", opacity: 0.25, cutoff: 0.75, alphaMode: "MASK", alphaCutoff: 0.75 },
])("carries coverage $alphaMode with opacity $opacity as base alpha", async (
  { mode, opacity, cutoff, alphaMode, alphaCutoff }: ICoverageCase,
): Promise<void> => {
  const model: IAutoMovieModel = createExportModel();
  Object.assign(model.materials[0]!, { alphaMode: mode, opacity, alphaCutoff: cutoff });
  const { asset, bind, errors }: ISurface = surface([model]);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", false)]!;
  assert.equal(errors.length, 0);
  assert.equal(material.alphaMode, alphaMode);
  assert.equal(material.alphaCutoff, alphaCutoff);
  assert.equal(material.pbrMetallicRoughness.baseColorFactor[3], opacity);
  await validate(asset);
});

interface IInertCase {
  extensions: string[];
  lobe: Partial<IAutoMovieMaterial>;
}

const BLACK: IAutoMovieMaterial.ISheen["color"] = { r: 0, g: 0, b: 0, a: null, hex: null };

test.each<IInertCase>([
  { extensions: [], lobe: { thickness: 0.25, thicknessTexture: "tile" } },
  { extensions: ["KHR_materials_transmission"], lobe: { transmission: 0.5, thickness: 0, thicknessTexture: "tile" } },
  { extensions: ["KHR_materials_specular"], lobe: { specularIntensity: 0, specularIntensityTexture: "tile" } },
  { extensions: [], lobe: { anisotropy: { strength: 0, rotationDeg: 30, texture: "tile" } } },
  { extensions: [], lobe: { sheen: { color: BLACK, roughness: 0.5 } } },
])("omits an invisible lobe %# without UVs, images or recipient support", async (
  { extensions, lobe }: IInertCase,
): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  Object.assign(model.materials[0]!, lobe);
  const { asset, bind, errors }: ISurface = surface([model], extensions);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", false)]!;
  assert.equal(errors.length, 0);
  assert.deepEqual(Object.keys(material.extensions ?? {}), extensions);
  assert.deepEqual([...asset.required], extensions);
  assert.equal(asset.images.length, 0);
  assert.equal(asset.textures.length, 0);
  await validate(asset);
});

test("requires UVs and recipient support for each visible lobe", async (): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  Object.assign(model.materials[0]!, {
    transmission: 0.5, thickness: 0.25, thicknessTexture: "tile",
    volumeAttenuation: { color: { r: 0.5, g: 0.25, b: 1, a: null, hex: null }, distance: 0.125 },
    anisotropy: { strength: 0.5, rotationDeg: 90, texture: null },
    sheen: { color: { ...BLACK, g: 0.25 }, roughness: 0.5 },
  } satisfies Partial<IAutoMovieMaterial>);
  const names: string[] = [
    "KHR_materials_transmission", "KHR_materials_sheen", "KHR_materials_anisotropy", "KHR_materials_volume",
  ];
  const flat: ISurface = surface([model], names);
  assert.equal(flat.bind(model, "mat-1", false), -1);
  assert.match(flat.errors[0]!.reason, /UV/u);
  for (const name of names) {
    const partial: ISurface = surface([model], names.filter((entry: string): boolean => entry !== name));
    assert.equal(partial.bind(model, "mat-1", true), -1);
    assert.equal(partial.errors.length, 1);
    assert.ok(partial.errors[0]!.reason.includes(name));
  }
  const { asset, bind, errors }: ISurface = surface([model], names);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", true)]!;
  assert.equal(errors.length, 0);
  assert.deepEqual(new Set(asset.required), new Set(names));
  const volume: NonNullable<IGltfMaterial["extensions"]>["KHR_materials_volume"] = material.extensions!.KHR_materials_volume!;
  assert.equal(volume.thicknessFactor, 0.25);
  assert.equal(asset.textures[volume.thicknessTexture!.index]!.source, 0);
  // A quarter turn in radians; the degree product rounds once before division.
  assert.ok(nclose(material.extensions!.KHR_materials_anisotropy!.anisotropyRotation, Math.PI / 2, 1e-15));
  await validate(asset);
});

test("requires UVs and recipient support for a specular map at the neutral strength", async (): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  model.materials[0]!.specularIntensityTexture = "tile";
  const flat: ISurface = surface([model], ["KHR_materials_specular"]);
  assert.equal(flat.bind(model, "mat-1", false), -1);
  assert.match(flat.errors[0]!.reason, /UV/u);
  const refused: ISurface = surface([model]);
  assert.equal(refused.bind(model, "mat-1", true), -1);
  assert.ok(refused.errors[0]!.reason.includes("KHR_materials_specular"));
  const { asset, bind, errors }: ISurface = surface([model], ["KHR_materials_specular"]);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", true)]!;
  assert.equal(errors.length, 0);
  const specular: NonNullable<IGltfMaterial["extensions"]>["KHR_materials_specular"] = material.extensions!.KHR_materials_specular!;
  assert.equal(specular.specularFactor, 1);
  assert.equal(asset.textures[specular.specularTexture!.index]!.source, 0);
  await validate(asset);
});

test("reports a refused material once for every part that cites it", (): void => {
  const model: IAutoMovieModel = createExportModel();
  model.materials[0]!.clearcoat = 0.5;
  const { asset, bind, errors }: ISurface = surface([model]);
  assert.equal(bind(model, "mat-1", true), -1);
  assert.equal(bind(model, "mat-1", true), -1);
  assert.equal(errors.length, 1);
  assert.equal(errors[0]!.value, "mat-1");
  assert.ok(errors[0]!.reason.includes("KHR_materials_clearcoat"));
  assert.equal(asset.materials.length, 0);
});
