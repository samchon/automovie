import { AutoMovieGeometryPicture } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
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
import type { IGltfSurface } from "./IGltfSurface";
import type { IGltfTextureInfo } from "./IGltfTextureInfo";
import type { IGltfAsset } from "./IGltfAsset";
import { createGltfNames } from "./createGltfNames";
import { prepareGltfMaterial } from "./prepareGltfMaterial";

/** A mesh with one coordinate set, and one without any. */
const FIRST: ReadonlySet<number> = new Set([0]);
const NONE: ReadonlySet<number> = new Set();

interface ISurface {
  asset: IGltfAsset;
  errors: IAutoMovieExportError[];
  bind: (
    model: IAutoMovieModel,
    id: string | null,
    uvs: ReadonlySet<number>,
    closed?: boolean,
  ) => IGltfSurface;
}

function surface(models: IAutoMovieModel[], extensions: string[] = [], spaces: "one" | "any" = "one"): ISurface {
  const asset: IGltfAsset = {
    buffer: { length: 0, limit: 65536, views: [], streams: [], accessors: [] },
    roots: [], nodes: [], meshes: [], materials: [], images: [], cameras: [], lights: [],
    skins: [], animations: [], textures: [], samplers: [], required: new Set(), movable: new Map(), cameraNodes: new Map(),
    meshNames: [], name: createGltfNames("source"),
  };
  const errors: IAutoMovieExportError[] = [];
  const table: Map<IAutoMovieModel, IExportAppearance> = new Map();
  for (const model of models)
    table.set(model, {
      materials: new Map(model.materials.map((entry: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [entry.id, entry])),
      images: new Map(model.images?.map((entry: IAutoMovieImage): [string, IAutoMovieImage] => [entry.id, entry])),
    });
  const bind: ReturnType<typeof prepareGltfMaterial> =
    prepareGltfMaterial(asset, new Map(), [], new Map(), errors, extensions, table, "scene.glb", undefined, spaces);
  return {
    asset, errors,
    bind: (model, id, uvs, closed = true): IGltfSurface => bind(model, id, uvs, (): boolean => closed),
  };
}

/** Members that the material lost or changed, with the kind of the change. */
function changes(surface: IGltfSurface): string[][] {
  return surface.outcomes
    .filter(({ status }: IAutoMovieExportOutcome): boolean => status !== "preserved")
    .map(({ source, status }: IAutoMovieExportOutcome): string[] => [...source, status]);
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
  const written: IGltfSurface = bind(model, "mat-1", FIRST);
  assert.equal(errors.length, 0);
  assert.deepEqual(written.coordinates, [{ set: 0, map: null }]);
  assert.deepEqual(changes(written), []);
  const texture: IGltfTextureInfo = asset.materials[written.index]!.pbrMetallicRoughness.baseColorTexture!;
  const transform: NonNullable<IGltfTextureInfo["extensions"]>["KHR_texture_transform"] = texture.extensions!.KHR_texture_transform;
  assert.ok(asset.required.has("KHR_texture_transform"));
  // The offsets, probe and products are exact binary fractions.
  assert.equal(transform.offset[0]! + transform.scale[0]! * 0.25, 0);
  assert.equal(transform.offset[1]! + transform.scale[1]! * 0.25, 1);
  const sampler: IGltfSampler = asset.samplers[asset.textures[texture.index]!.sampler]!;
  assert.deepEqual(sampler, { wrapS: 33648, wrapT: 10497, minFilter: 9986, magFilter: 9728 });
  // A mesh without coordinates gets the same material without the picture.
  const bare: IGltfSurface = bind(model, "mat-1", NONE);
  assert.equal(asset.materials[bare.index]!.pbrMetallicRoughness.baseColorTexture, undefined);
  assert.deepEqual(bare.coordinates, []);
  assert.match(errors[0]!.reason, /UV/u);
});

interface IMappingCase {
  extensions: string[];
  rotation: number;
  scale: number;
}

test.each([
  { extensions: [], rotation: 0, scale: 2 },
  { extensions: ["KHR_texture_transform"], rotation: 45, scale: 2 },
  { extensions: ["KHR_texture_transform"], rotation: 0, scale: Number.MIN_VALUE },
])("moves a mapping without a written form into its own coordinates %#", ({ extensions, rotation, scale }: IMappingCase): void => {
  const model: IAutoMovieModel = mapped({ offset: { x: 1, y: 0 }, scale: { x: scale, y: 1 }, rotationDeg: rotation });
  model.materials[0]!.occlusionTexture = "tile";
  const { asset, bind, errors }: ISurface = surface([model], extensions);
  const written: IGltfSurface = bind(model, "mat-1", FIRST);
  assert.equal(errors.length, 0);
  assert.deepEqual(changes(written), [["baseColorTexture", "baked"]]);
  assert.equal(asset.required.size, 0);
  // The occlusion reads the source's own set, and each texture names its set.
  const material: IGltfMaterial = asset.materials[written.index]!;
  const color: IGltfTextureInfo = material.pbrMetallicRoughness.baseColorTexture!;
  assert.equal(color.extensions, undefined);
  assert.equal(written.coordinates.length, 2);
  assert.deepEqual(written.coordinates[material.occlusionTexture!.texCoord ?? 0], { set: 0, map: null });
  assert.equal(written.coordinates[color.texCoord ?? 0]!.map!.u0, 1);
});

test("numbers the sets a floor reads without a gap and leaves out what a mesh has no set for", async (): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  const on = (texCoord: number, colorSpace: "linear" | "srgb"): IAutoMovieTextureReference =>
    ({ asset: "tile", texCoord, colorSpace });
  // The occlusion is bound before the color and still keeps the number of its set.
  Object.assign(model.materials[0]!, { occlusionTexture: on(1, "linear"), baseColorTexture: on(0, "srgb") });
  const both: ISurface = surface([model]);
  const floor: IGltfSurface = both.bind(model, "mat-1", new Set([0, 1]));
  const material: IGltfMaterial = both.asset.materials[floor.index]!;
  assert.deepEqual(floor.coordinates, [{ set: 0, map: null }, { set: 1, map: null }]);
  assert.equal(material.pbrMetallicRoughness.baseColorTexture!.texCoord, undefined);
  assert.equal(material.occlusionTexture!.texCoord, 1);
  await validate(both.asset);
  const partial: IGltfSurface = both.bind(model, "mat-1", FIRST);
  assert.deepEqual(partial.coordinates, [{ set: 0, map: null }]);
  assert.equal(both.asset.materials[partial.index]!.occlusionTexture, undefined);
  // Keep the same sRGB texture. The linear occlusion map shares only its image.
  const color: number = both.asset.materials[partial.index]!.pbrMetallicRoughness.baseColorTexture!.index;
  assert.equal(color, material.pbrMetallicRoughness.baseColorTexture!.index);
  assert.notEqual(color, material.occlusionTexture!.index);
  assert.equal(both.asset.textures[color]!.source, 0);
  assert.equal(both.asset.textures[material.occlusionTexture!.index]!.source, 0);
  assert.match(both.errors[0]!.reason, /UV set 1/u);
  // Alone, a relief on the third set becomes the first set of the file.
  Object.assign(model.materials[0]!, { occlusionTexture: null, baseColorTexture: null, normalTexture: on(2, "linear") });
  const relief: ISurface = surface([model]);
  const wall: IGltfSurface = relief.bind(model, "mat-1", new Set([0, 2]));
  assert.deepEqual(wall.coordinates, [{ set: 2, map: null }]);
  assert.deepEqual(wall.frame, { set: 2, map: null });
  assert.equal(relief.asset.materials[wall.index]!.normalTexture!.texCoord, undefined);
});

test("reports malformed embedded data and writes the material without it", (): void => {
  const model: IAutoMovieModel = mapped({ offset: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, rotationDeg: 0 });
  model.images![0]!.data = "%";
  const { asset, bind, errors }: ISurface = surface([model], ["KHR_texture_transform"]);
  const { index }: IGltfSurface = bind(model, "mat-1", FIRST);
  assert.equal(asset.materials[index]!.pbrMetallicRoughness.baseColorTexture, undefined);
  assert.equal(errors.length, 1);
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
  // Writing a material reads its name and reports its members. No later use reads it again.
  for (const id of [0, 95, 31]) bind(model, String(id), NONE);
  reads = 0;
  for (const id of [95, 31, 0, 95, 31, 0]) {
    const { index }: IGltfSurface = bind(model, String(id), NONE);
    assert.equal(asset.materials[index]!.pbrMetallicRoughness.metallicFactor, id / 128);
  }
  const { index }: IGltfSurface = bind(other, "0", NONE);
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
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", NONE).index]!;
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
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", NONE).index]!;
  assert.equal(errors.length, 0);
  assert.deepEqual(Object.keys(material.extensions ?? {}), extensions);
  assert.deepEqual([...asset.required], extensions);
  assert.equal(asset.images.length, 0);
  assert.equal(asset.textures.length, 0);
  await validate(asset);
});

test("leaves out what needs UVs of each visible lobe and drops those the recipient lacks", async (): Promise<void> => {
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
  // Anisotropy needs the coordinates' own direction. The volume goes on without its map.
  const plain: IGltfMaterial = flat.asset.materials[flat.bind(model, "mat-1", NONE).index]!;
  assert.deepEqual(Object.keys(plain.extensions!).sort(), [
    "KHR_materials_sheen", "KHR_materials_transmission", "KHR_materials_volume",
  ]);
  assert.equal(plain.extensions!.KHR_materials_volume!.thicknessTexture, undefined);
  assert.equal(flat.errors.length, 1);
  assert.match(flat.errors[0]!.reason, /UV/u);
  // An open surface encloses no volume.
  const open: ISurface = surface([model], names);
  const sheet: IGltfMaterial = open.asset.materials[open.bind(model, "mat-1", FIRST, false).index]!;
  assert.deepEqual(Object.keys(sheet.extensions!).sort(), [
    "KHR_materials_anisotropy", "KHR_materials_sheen", "KHR_materials_transmission",
  ]);
  for (const name of names) {
    const partial: ISurface = surface([model], names.filter((entry: string): boolean => entry !== name));
    const written: IGltfSurface = partial.bind(model, "mat-1", FIRST);
    assert.equal(partial.errors.length, 0);
    assert.ok(!Object.keys(partial.asset.materials[written.index]!.extensions!).includes(name));
    const volume: string[][] = [["thickness", "unsupported"], ["thicknessTexture", "unsupported"], ["volumeAttenuation", "unsupported"]];
    assert.deepEqual(changes(written), {
      KHR_materials_transmission: [["transmission", "unsupported"], ...volume],
      KHR_materials_sheen: [["sheen", "unsupported"]],
      KHR_materials_anisotropy: [["anisotropy", "unsupported"]],
      KHR_materials_volume: volume,
    }[name]);
  }
  const { asset, bind, errors }: ISurface = surface([model], names);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", FIRST).index]!;
  assert.equal(errors.length, 0);
  assert.deepEqual(new Set(asset.required), new Set(names));
  const volume: NonNullable<IGltfMaterial["extensions"]>["KHR_materials_volume"] = material.extensions!.KHR_materials_volume!;
  assert.equal(volume.thicknessFactor, 0.25);
  assert.equal(asset.textures[volume.thicknessTexture!.index]!.source, 0);
  // A quarter turn in radians; the degree product rounds once before division.
  assert.ok(nclose(material.extensions!.KHR_materials_anisotropy!.anisotropyRotation, Math.PI / 2, 1e-15));
  await validate(asset);
});

test("writes a clear coat with its own roughness and drops both for a lesser recipient", async (): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  Object.assign(model.materials[0]!, { clearcoat: 0.75, clearcoatRoughness: 0.25 } satisfies Partial<IAutoMovieMaterial>);
  const { asset, bind }: ISurface = surface([model], ["KHR_materials_clearcoat"]);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", FIRST).index]!;
  assert.deepEqual(material.extensions!.KHR_materials_clearcoat, { clearcoatFactor: 0.75, clearcoatRoughnessFactor: 0.25 });
  await validate(asset);
  const lesser: ISurface = surface([model]);
  assert.deepEqual(changes(lesser.bind(model, "mat-1", FIRST)), [["clearcoat", "unsupported"], ["clearcoatRoughness", "unsupported"]]);
});

test("writes the highlight of fibres across them", (): void => {
  const model: IAutoMovieModel = tiled();
  Object.assign(model.materials[0]!, {
    anisotropy: { strength: 0.5, rotationDeg: 30, texture: null },
    fibre: { spreadAlongDeg: 8, tiltDeg: 3 },
  } satisfies Partial<IAutoMovieMaterial>);
  const { asset, bind }: ISurface = surface([model], ["KHR_materials_anisotropy"]);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", FIRST).index]!;
  assert.ok(nclose(material.extensions!.KHR_materials_anisotropy!.anisotropyRotation, (120 * Math.PI) / 180, 1e-15));
});

test("leaves out a specular map without UVs and drops it for a lesser recipient", async (): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  model.materials[0]!.specularIntensityTexture = "tile";
  const flat: ISurface = surface([model], ["KHR_materials_specular"]);
  const plain: IGltfMaterial = flat.asset.materials[flat.bind(model, "mat-1", NONE).index]!;
  assert.deepEqual(
    [plain.extensions!.KHR_materials_specular!.specularFactor, plain.extensions!.KHR_materials_specular!.specularTexture],
    [1, undefined],
  );
  assert.match(flat.errors[0]!.reason, /UV/u);
  const lesser: ISurface = surface([model]);
  assert.deepEqual(changes(lesser.bind(model, "mat-1", NONE)), [["specularIntensityTexture", "unsupported"]]);
  assert.equal(lesser.asset.images.length, 0);
  const { asset, bind, errors }: ISurface = surface([model], ["KHR_materials_specular"]);
  const material: IGltfMaterial = asset.materials[bind(model, "mat-1", FIRST).index]!;
  assert.equal(errors.length, 0);
  const specular: NonNullable<IGltfMaterial["extensions"]>["KHR_materials_specular"] = material.extensions!.KHR_materials_specular!;
  assert.equal(specular.specularFactor, 1);
  assert.equal(asset.textures[specular.specularTexture!.index]!.source, 0);
  await validate(asset);
});

test("reports a color space once for every part that cites the material, and binds the picture", (): void => {
  const model: IAutoMovieModel = tiled();
  model.materials[0]!.baseColorTexture = { asset: "tile", texCoord: 0, colorSpace: "linear" };
  const { asset, bind, errors }: ISurface = surface([model]);
  const { index }: IGltfSurface = bind(model, "mat-1", FIRST);
  assert.equal(bind(model, "mat-1", FIRST).index, index);
  assert.equal(errors.length, 1);
  assert.equal(errors[0]!.value, "tile");
  assert.equal(asset.materials.length, 1);
  assert.equal(asset.materials[index]!.pbrMetallicRoughness.baseColorTexture!.index, 0);
});

test("writes a person's skin and names what glTF cannot hold", async (): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  Object.assign(model.materials[0]!, {
    subsurfaceRadius: { r: 0.004, g: 0.001, b: 0.0005 }, decal: true, overlays: [], clearcoat: 0.5,
    normalTexture: "tile", detailNormalTexture: "tile",
  } satisfies Partial<IAutoMovieMaterial>);
  const { asset, bind, errors }: ISurface = surface([model]);
  const written: IGltfSurface = bind(model, "mat-1", FIRST);
  assert.equal(errors.length, 0);
  assert.deepEqual(changes(written).map(([member]: string[]): string | undefined => member).sort(), [
    "clearcoat", "decal", "detailNormalTexture", "subsurfaceRadius",
  ]);
  assert.equal(asset.materials[written.index]!.normalTexture!.index, 0);
  await validate(asset);
});

test("names the ink and the bands of a cartoon look as lost, and writes the physical material", (): void => {
  const physical: IAutoMovieModel = createExportModel();
  const plain: ISurface = surface([physical]);
  const model: IAutoMovieModel = createExportModel();
  Object.assign(model.materials[0]!, {
    ink: { depth: false, widthScale: 0.75 }, bands: { specular: 0.5, rim: null },
  } satisfies Partial<IAutoMovieMaterial>);
  const drawn: ISurface = surface([model]);
  const written: IGltfSurface = drawn.bind(model, "mat-1", NONE);
  assert.deepEqual(changes(written).sort(([a], [b]) => a!.localeCompare(b!)), [
    ["bands", "unsupported"], ["ink", "unsupported"],
  ]);
  plain.bind(physical, "mat-1", NONE);
  assert.deepEqual(plain.errors, []);
  assert.deepEqual([drawn.errors, drawn.asset.materials], [[], plain.asset.materials]);
});

test("a detail map without a normal map is the normal map", (): void => {
  const model: IAutoMovieModel = tiled();
  Object.assign(model.materials[0]!, { detailNormalTexture: "tile", detailNormalScale: 0.25 } satisfies Partial<IAutoMovieMaterial>);
  const { asset, bind }: ISurface = surface([model]);
  const written: IGltfSurface = bind(model, "mat-1", FIRST);
  assert.deepEqual(changes(written), []);
  assert.deepEqual(written.frame, { set: 0, map: null });
  assert.equal(asset.materials[written.index]!.normalTexture!.scale, 0.25);
});

test("writes a channel that absorbs all light as the least normal number", async (): Promise<void> => {
  const model: IAutoMovieModel = tiled();
  Object.assign(model.materials[0]!, {
    transmission: 1, thickness: 0.25, volumeAttenuation: { color: { ...BLACK, g: 0.5 }, distance: 0.125 },
  } satisfies Partial<IAutoMovieMaterial>);
  const { asset, bind }: ISurface = surface([model], ["KHR_materials_transmission", "KHR_materials_volume"]);
  const written: IGltfSurface = bind(model, "mat-1", NONE);
  assert.deepEqual(changes(written), [["volumeAttenuation", "approximated"]]);
  assert.deepEqual(
    asset.materials[written.index]!.extensions!.KHR_materials_volume!.attenuationColor,
    [2 ** -126, 0.5, 2 ** -126],
  );
  await validate(asset);
});

test("shares a sampler between color and data unless one picture is both", (): void => {
  const model: IAutoMovieModel = tiled();
  model.images!.push({
    id: "relief", mimeType: "image/png",
    data: AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: 1, height: 1, channels: 4, pixels: Uint8Array.of(128, 128, 255, 255),
    }),
  });
  Object.assign(model.materials[0]!, { baseColorTexture: "tile", normalTexture: "relief" });
  const crate: ISurface = surface([model]);
  crate.bind(model, "mat-1", FIRST);
  assert.deepEqual([crate.asset.samplers.length, crate.asset.textures.length], [1, 2]);
  model.materials[0]!.normalTexture = "tile";
  const both: ISurface = surface([model]);
  both.bind(model, "mat-1", FIRST);
  assert.deepEqual([both.asset.samplers.length, both.asset.textures.length, both.asset.images.length], [2, 2, 1]);
  // A recipient that reads the space from the slot needs one sampler and one texture.
  const exact: ISurface = surface([model], [], "any");
  exact.bind(model, "mat-1", FIRST);
  assert.deepEqual([exact.asset.samplers.length, exact.asset.textures.length, exact.asset.images.length], [1, 1, 1]);
});
