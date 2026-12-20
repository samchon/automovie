import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import type {
  IAutoMovieExportFile,
  IAutoMovieExportProduction,
  IAutoMovieExportResource,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieSceneDisplay,
} from "@automovie/interface";
import { type Document, WebIO } from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { createExportModel } from "../../test/export/createExportModel";

// Facade-level suite: each case drives the production batch through the
// public admission, so mandatory admission validation runs in every case.
// Work is counted only through counting getters and the resolver, both owned
// by the fixture, and always compared between two equally validated sources.

const request: IAutoMovieExportProduction = {
  type: "production", production: "film", revision: "rev",
  evaluation: { type: "range", start: 0, end: 2 },
  target: { format: "glb", recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
  required: ["timing", "geometry", "texture"], budgets: [],
  allow: [
    { feature: "geometry", loss: "approximated", source: null },
    { feature: "timing", loss: "approximated", source: null },
  ],
  limits: { outputBytes: 100000, captureBytes: 4096, samples: 5 },
};

interface IShotSource {
  readonly scene: string;
  readonly model: IAutoMovieModel;
}

interface IDelivery {
  readonly resolved: string[];
  readonly files: readonly IAutoMovieExportFile[];
}

/** A 2x2 RGBA PNG whose first pixel carries the given red value. */
function png(red: number): Uint8Array<ArrayBuffer> {
  return new Uint8Array(Buffer.from(AutoMovieGeometryPicture.encodeAutoMoviePng({
    width: 2, height: 2, channels: 4,
    pixels: Uint8Array.of(red, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 255, 255, 255),
  }), "base64"));
}

/** One textured triangle whose index reads are counted. */
function texturedModel(id: string, texture: string, order: readonly number[], counter: { reads: number }): IAutoMovieModel {
  const model: IAutoMovieModel = { ...createExportModel(), id };
  model.materials[0]!.baseColorTexture = texture;
  model.parts[0]!.geometry = {
    type: "mesh",
    mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null,
      uvs: [0, 0, 1, 0, 0, 1], skin: null,
      get indices(): number[] {
        ++counter.reads;
        return [...order];
      },
    },
  };
  return model;
}

function resource(id: string, bytes: Uint8Array): IAutoMovieExportResource {
  return {
    id, digest: "sha256:" + createHash("sha256").update(bytes).digest("hex"),
    mimeType: "image/png", bytes: bytes.length, distributable: true,
    texture: { row: "first", premultiplied: false },
  };
}

/** Deliver one hard-cut shot per source, each a single frame of its own scene. */
async function deliver(
  shots: readonly IShotSource[],
  images: ReadonlyMap<string, Uint8Array<ArrayBuffer>>,
): Promise<IDelivery> {
  const models: IAutoMovieModel[] = [...new Set(shots.map((shot: IShotSource): IAutoMovieModel => shot.model))];
  const scenes: IAutoMovieSceneDisplay[] = shots.map((shot: IShotSource): IAutoMovieSceneDisplay => ({
    id: shot.scene, name: null, lights: [], cameras: [],
    nodes: [{
      id: "prop", model: shot.model.id, motion: null, pose: null,
      transform: {
        translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    }],
  }));
  const segments: IAutoMovieExportSource.ISegment[] = shots.map((shot: IShotSource, origin: number): IAutoMovieExportSource.ISegment => ({
    start: origin, end: origin + 1, scene: shot.scene,
    binding: { origin, camera: null, aspectRatio: 2, topology: "constant", shot: "still", clip: null },
  }));
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: { ...request, evaluation: { type: "range", start: 0, end: shots.length } },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "rev", captureBytes: 0, basis: "right-handed-y-up", metersPerUnit: 1,
      models, clips: [], scenes, outcomes: [], release(): void {},
      resources: [...images].map(([id, bytes]: [string, Uint8Array]): IAutoMovieExportResource => resource(id, bytes)),
      production: {
        id: "film", frames: shots.length, frameRate: { numerator: 24, denominator: 1 }, segments,
      },
    }) },
  });
  assert.ok(admitted.success, JSON.stringify(admitted));
  const resolved: string[] = [];
  const plan: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare(
    async (asset: IAutoMovieExportResource): Promise<Uint8Array> => {
      resolved.push(asset.id);
      // Hand over a fresh copy so no later assertion can alias the source.
      return images.get(asset.id)!.slice();
    },
  );
  assert.ok(plan.success, JSON.stringify(plan));
  const written: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(written.success);
  return { resolved, files: written.value.files };
}

async function read(files: readonly IAutoMovieExportFile[], name: string): Promise<Document> {
  const file: IAutoMovieExportFile | undefined = files.find((item: IAutoMovieExportFile): boolean => item.name === name);
  assert.ok(file, name);
  return new WebIO().readBinary(file.bytes);
}

function image(document: Document): Uint8Array {
  const textures: ReturnType<ReturnType<Document["getRoot"]>["listTextures"]> = document.getRoot().listTextures();
  assert.equal(textures.length, 1);
  return textures[0]!.getImage()!;
}

function indices(document: Document): number[] {
  return [...document.getRoot().listMeshes()[0]!.listPrimitives()[0]!.getIndices()!.getArray()!];
}

describe("production shot batch", (): void => {
  test("resolves a shared external image once and gives each shot its exact bytes", async (): Promise<void> => {
    const shared: Uint8Array<ArrayBuffer> = png(255);
    const counter: { reads: number } = { reads: 0 };
    const model: IAutoMovieModel = texturedModel("model-1", "project/shared.png", [0, 1, 2], counter);
    const { resolved, files }: IDelivery = await deliver(
      [{ scene: "a", model }, { scene: "b", model }], new Map([["project/shared.png", shared]]));
    assert.deepEqual(resolved, ["project/shared.png"]);
    assert.deepEqual(files.map((file: IAutoMovieExportFile): string => file.name),
      ["shot-0/scene.glb", "shot-1/scene.glb", "timeline.json"]);
    assert.notEqual(files[0]!.bytes.buffer, files[1]!.bytes.buffer);
    const [first, second]: Document[] = await Promise.all(
      ["shot-0/scene.glb", "shot-1/scene.glb"].map((name: string): Promise<Document> => read(files, name)));
    for (const document of [first!, second!]) {
      assert.deepEqual(image(document), shared);
      assert.deepEqual(indices(document), [0, 1, 2]);
    }
    // Clearing one delivered shot leaves the other shot's decoded content intact.
    files[0]!.bytes.fill(0);
    const survivor: Document = await read(files, "shot-1/scene.glb");
    assert.deepEqual(image(survivor), shared);
    assert.deepEqual(indices(survivor), [0, 1, 2]);
  });

  test("realizes a model shared by two scenes no more often than a single shot", async (): Promise<void> => {
    const images: Map<string, Uint8Array<ArrayBuffer>> = new Map([["project/shared.png", png(255)]]);
    const single: { reads: number } = { reads: 0 };
    const once: IAutoMovieModel = texturedModel("model-1", "project/shared.png", [0, 1, 2], single);
    await deliver([{ scene: "a", model: once }], images);
    const double: { reads: number } = { reads: 0 };
    const twice: IAutoMovieModel = texturedModel("model-1", "project/shared.png", [0, 1, 2], double);
    await deliver([{ scene: "a", model: twice }, { scene: "b", model: twice }], images);
    // Admission validates the one model identically in both deliveries, so
    // any additional read can only come from re-realizing it for shot b.
    assert.ok(single.reads > 0);
    assert.equal(double.reads, single.reads);
  });

  test("keeps a second image source and a changed geometry out of a stale result", async (): Promise<void> => {
    const red: Uint8Array<ArrayBuffer> = png(255);
    const dim: Uint8Array<ArrayBuffer> = png(64);
    const counter: { reads: number } = { reads: 0 };
    const opening: IAutoMovieModel = texturedModel("model-1", "project/red.png", [0, 1, 2], counter);
    const reverse: IAutoMovieModel = texturedModel("model-2", "project/dim.png", [0, 2, 1], counter);
    const split: IDelivery = await deliver(
      [{ scene: "a", model: opening }, { scene: "b", model: reverse }],
      new Map([["project/red.png", red], ["project/dim.png", dim]]));
    assert.deepEqual(split.resolved, ["project/dim.png", "project/red.png"]);
    const [first, second]: Document[] = await Promise.all(
      ["shot-0/scene.glb", "shot-1/scene.glb"].map((name: string): Promise<Document> => read(split.files, name)));
    assert.deepEqual(image(first!), red);
    assert.deepEqual(indices(first!), [0, 1, 2]);
    assert.deepEqual(image(second!), dim);
    assert.deepEqual(indices(second!), [0, 2, 1]);

    // A later admission of the same identifiers with a changed image and
    // winding must reflect only its own generation.
    const later: IDelivery = await deliver(
      [{ scene: "a", model: texturedModel("model-1", "project/red.png", [0, 2, 1], { reads: 0 }) }],
      new Map([["project/red.png", dim]]));
    assert.deepEqual(later.resolved, ["project/red.png"]);
    const changed: Document = await read(later.files, "shot-0/scene.glb");
    assert.deepEqual(image(changed), dim);
    assert.deepEqual(indices(changed), [0, 2, 1]);
  });
});
