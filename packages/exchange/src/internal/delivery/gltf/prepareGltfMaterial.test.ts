import { AutoMovieCorePicture } from "@automovie/core";
import type {
  IAutoMovieExportError,
  IAutoMovieImage,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieTextureReference,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createExportModel } from "../../../internal/test/export/createExportModel";
import type { IExportAppearance } from "../admission/IExportAppearance";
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

function mapped(transform: IAutoMovieTextureReference.ITransform): IAutoMovieModel {
  const model: IAutoMovieModel = createExportModel();
  model.images = [{
    id: "tile", mimeType: "image/png",
    data: AutoMovieCorePicture.encodeAutoMoviePng({
      width: 1, height: 1, channels: 4, pixels: Uint8Array.of(225, 0, 40, 255),
    }),
  }];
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
