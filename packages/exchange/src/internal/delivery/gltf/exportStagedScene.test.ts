import { AutoMovieGeometryPicture } from "@automovie/geometry";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import type {
  AutoMovieExportFeature,
  IAutoMovieCamera,
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportResource,
  IAutoMovieExportScene,
  IAutoMovieExportSource,
  IAutoMovieLight,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
} from "@automovie/interface";
import { Document, type Node, WebIO } from "@gltf-transform/core";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { createExportModel } from "../../../internal/test/export/createExportModel";
import { checkGltfFiles } from "../../../internal/test/export/checkGltfFiles";

const request: IAutoMovieExportScene = {
  type: "scene", scene: "stage", aspectRatio: 2, evaluation: { type: "rest" }, revision: "r1",
  target: {
    format: "gltf", recipient: "Khronos 2.0", extensions: ["KHR_lights_punctual"],
    influences: 4, spotPenumbra: 0.25,
  },
  required: ["camera", "light", "geometry", "material", "texture", "hierarchy"],
  budgets: [], allow: [{ source: null, feature: "light", loss: "approximated" }],
  limits: { captureBytes: 4096, outputBytes: 65536, samples: 1 },
};

interface IChanges {
  readonly repeated?: boolean;
  readonly multiple?: boolean;
  readonly request?: Partial<IAutoMovieExportScene>;
  readonly mimeType?: string;
  readonly stage?: (scene: IAutoMovieSceneDisplay) => void;
  /** Receives what the admission tells. Without it, the admission must have nothing to tell. */
  readonly told?: IAutoMovieExportError[];
}

function capture(
  format: "gltf" | "glb",
  release: () => void,
  texture: IAutoMovieExportResource.ITexture,
  changes: IChanges = {},
): IAutoMovieExportAdmission {
  const model: IAutoMovieModel = createExportModel();
  model.materials[0]!.baseColorTexture = "project/image.png";
  const ids: string[] = ["project/image.png"];
  if (changes.multiple) {
    model.materials[0]!.emissiveTexture = "project/j.png";
    model.materials[0]!.occlusionTexture = "project/k.png";
    ids.push("project/j.png", "project/k.png");
  }
  model.parts[0]!.geometry = {
    type: "mesh",
    mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null,
      uvs: [0, 0, 1, 0, 0, 1], indices: [0, 1, 2], skin: null,
    },
  };
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const scene: IAutoMovieSceneDisplay = {
    id: "stage", name: null,
    nodes: [{ id: "placed", model: model.id, transform, motion: null, pose: null }],
    cameras: [{
      id: "wide", transform, fovY: 90, near: 0.1, far: 100,
      depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
    }],
    lights: [{
      id: "key", type: "spot", coneAngle: 30, intensity: 10, range: 0, transform,
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
    }],
  };
  changes.stage?.(scene);
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: changes.repeated ? {
      ...request, type: "production", production: "film", evaluation: { type: "range", start: 0, end: 2 },
      target: { ...request.target, format },
    } : { ...request, ...changes.request, target: { ...request.target, ...changes.request?.target, format } },
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [model], scenes: [scene], clips: [], outcomes: [], release,
        production: changes.repeated ? {
          id: "film", frames: 2, frameRate: { numerator: 24, denominator: 1 },
          segments: [0, 1].map((origin: number): IAutoMovieExportSource.ISegment => ({
            start: origin, end: origin + 1, scene: "stage",
            binding: { origin, shot: "same", clip: null, topology: "constant", camera: "wide", aspectRatio: 2 },
          })),
        } : null,
        resources: ids.map((id: string): IAutoMovieExportResource => ({
          id,
          digest: "sha256:a9bebe8d08ba64944c16dfe533d4ea61d22e7f92f4d509a1f718dc8fca08aab4",
          mimeType: changes.mimeType ?? "image/png", bytes: 86, distributable: true, texture,
        })),
      }),
    },
  });
  assert.ok(result.success);
  if (changes.told) changes.told.push(...(result.warnings ?? []));
  else assert.deepEqual(result.warnings ?? [], []);
  return result.value;
}

/** Path and value of each finding beside a prepared delivery. */
function findings(plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>>): [string, string | number | null][] {
  return (plan.warnings ?? []).map(({ path, value }: IAutoMovieExportError): [string, string | number | null] => [path, value]);
}

function checker(): Buffer {
  return Buffer.from(AutoMovieGeometryPicture.encodeAutoMoviePng({
    width: 2, height: 2, channels: 4,
    pixels: Uint8Array.of(255, 0, 0, 127, 0, 255, 0, 128, 0, 0, 255, 255, 255, 255, 255, 0),
  }), "base64");
}

describe("staged file set", (): void => {
  test.each(["glb", "gltf"] as const)("resolves only selected surfaces while retaining a hidden joint in %s", async (format: "glb" | "gltf"): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const first: IAutoMovieModelPart = model.parts[0]!;
    const bytes: Buffer = checker();
    const texture: IAutoMovieExportResource = {
      id: "paint.png", bytes: bytes.length, mimeType: "image/png", distributable: true,
      digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes), texture: { row: "first", premultiplied: false },
    };
    const restricted: IAutoMovieExportResource = { ...texture, id: "hidden.png", distributable: false };
    model.materials[0]!.baseColorTexture = texture.id;
    model.materials.push({ ...model.materials[0]!, id: "hidden", baseColorTexture: restricted.id });
    first.geometry = { type: "mesh", mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: [0, 0, 1, 0, 0, 1],
      indices: [0, 1, 2], skin: null,
    } };
    first.transform = at(1);
    const second: IAutoMovieModelPart = {
      ...first, id: "second", transform: at(2),
      geometry: { type: "mesh", mesh: { ...first.geometry.mesh, skin: {
        joints: ["hinge"], binds: [at(3)], boneIndices: new Uint16Array(12),
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      } } },
    };
    let reads: number = 0;
    model.parts.push(second, { ...first, id: "hinge", transform: at(4), material: "hidden" }, {
      ...first, id: "omitted", material: "hidden",
      get transform(): IAutoMovieTransform { ++reads; return at(5); },
    });
    const calls: string[] = [];
    const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request: {
        ...request, type: "selection", target: { ...request.target, format }, required: ["texture", "skin"],
        placements: [{ id: "a", parts: [first.id] }, { id: "b", parts: [second.id] }],
      },
      source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [model], clips: [], production: null, resources: [restricted, texture], outcomes: [],
        scenes: [{ id: "stage", name: null, cameras: [], lights: [], nodes: [
          { id: "b", model: model.id, transform: at(20), pose: null, motion: null },
          { id: "a", model: model.id, transform: at(10), pose: null, motion: null },
        ] }],
        release(): void { calls.push("release"); },
      }) },
    });
    if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
    const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admitted.value.prepare(
      async (resource: IAutoMovieExportResource): Promise<Uint8Array> => { calls.push(resource.id); return bytes; },
    );
    if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
    const output: ReturnType<typeof prepared.value.write> = prepared.value.write();
    assert.ok(output.success);
    assert.deepEqual(calls, ["paint.png", "release"]);
    const files: readonly IAutoMovieExportFile[] = output.value.files;
    await checkGltfFiles(files);
    const io: WebIO = new WebIO();
    const doc: Document = format === "glb" ? await io.readBinary(files[0]!.bytes) : await io.readJSON({
      json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
      resources: Object.fromEntries(files.slice(1).map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] =>
        [file.name, file.bytes])),
    });
    const nodes: Node[] = doc.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null);
    assert.equal(nodes.length, 2);
    assert.ok(nclose(nodes[0]!.getWorldTranslation()[0], 11, 0));
    const hinge: Node = nodes[1]!.getSkin()!.listJoints()[0]!;
    assert.equal(hinge.getMesh(), null);
    assert.ok(nclose(hinge.getWorldTranslation()[0], 24, 0));
    // The second surface starts at 2 in model space. The joint bound at 3.
    assert.ok(nclose(nodes[1]!.getSkin()!.getInverseBindMatrices()!.getElement(0, [])[12]!, -1, 0));
    assert.equal(reads, 0);

    function at(x: number): IAutoMovieTransform {
      return {
        translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      };
    }
  });

  test.each(["asset", "lod", "prop", "imported", "none"] as const)("refuses proxy substitution for a selected %s binding", async (kind: "asset" | "lod" | "prop" | "imported" | "none"): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const id: string = "registered.glb";
    const digest: string = "sha256:" + "1".repeat(64);
    if (kind === "asset" || kind === "imported") model.asset = id;
    if (kind === "imported") model.origin = "imported";
    if (kind === "lod" || kind === "imported") model.imported = {
      assets: [{ path: id, digest }], lod: [{ level: "near", asset: id, digest }],
    };
    // An import without any file has no path to name.
    if (kind === "none") model.imported = { assets: [], lod: [] };
    const calls: string[] = [];
    const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request: {
        ...request, type: "model", model: model.id, required: [],
        allow: [{ feature: "geometry", loss: "approximated", source: null }],
      },
      source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: kind === "prop" ? [] : [model], clips: [], production: null, outcomes: [], scenes: [],
        props: kind === "prop" ? [{ node: model.id, model, modelRef: id }] : [],
        resources: [{ id, digest, mimeType: "model/gltf-binary", bytes: 1024, distributable: true }],
        release(): void { calls.push("release"); },
      }) },
    });
    if (!admission.success) assert.fail(JSON.stringify(admission.errors));
    const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admission.value.prepare(
      async (): Promise<null> => { calls.push("resolve"); return null; },
    );
    assert.ok(!plan.success);
    assert.deepEqual(
      plan.errors.map((error: IAutoMovieExportError): unknown[] => [error.kind, error.path, error.value]),
      kind === "none"
        ? [["binding", JSON.stringify(["model", model.id]), null], ["binding", "request", null]]
        : [
            ["resource", "resources", id],
            ["binding", JSON.stringify(["model", model.id]), id],
            ["binding", "request", null],
          ],
    );
    assert.deepEqual(calls, kind === "none" ? ["release"] : ["resolve", "release"]);
  });

  test.each(["glb", "gltf"] as const)(
    "decodes an imported glTF appearance from its resolved bytes for %s export instead of dropping it",
    async (format): Promise<void> => {
      // Build a real GLB with one triangle and one red PBR material, distinct from the proxy model.
      const doc: Document = new Document();
      const buf = doc.createBuffer();
      const pos = doc.createAccessor().setType("VEC3").setArray(new Float32Array([0, 0, 0, 2, 0, 0, 0, 3, 0])).setBuffer(buf);
      const mat = doc.createMaterial("red").setBaseColorFactor([0.8, 0.1, 0.1, 1]).setMetallicFactor(0).setRoughnessFactor(0.5);
      const prim = doc.createPrimitive().setAttribute("POSITION", pos).setMaterial(mat);
      const mesh = doc.createMesh("importedTriangle").addPrimitive(prim);
      const node = doc.createNode("triNode").setMesh(mesh);
      doc.createScene("scene").addChild(node);
      const glb: Uint8Array<ArrayBuffer> = new Uint8Array(await new WebIO().writeBinary(doc));
      const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(glb);
      const id: string = "imported.glb";
      const model: IAutoMovieModel = createExportModel();
      model.origin = "imported";
      model.asset = id;
      model.imported = {
        assets: [{ path: id, digest }],
        lod: [{ level: "near", asset: id, digest }],
      };
      const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
        request: {
          ...request,
          type: "model",
          model: model.id,
          target: { ...request.target, format },
          required: [],
          allow: [{ feature: "geometry", loss: "approximated", source: null }],
        },
        source: {
          acquire: (): IAutoMovieExportSource.IGeneration => ({
            revision: "r1",
            basis: "right-handed-y-up",
            metersPerUnit: 1,
            captureBytes: 0,
            models: [model],
            clips: [],
            production: null,
            outcomes: [],
            scenes: [],
            resources: [{ id, digest, mimeType: "model/gltf-binary", bytes: glb.byteLength, distributable: true }],
            release(): void {},
          }),
        },
      });
      if (!admission.success) assert.fail(JSON.stringify(admission.errors));
      const prepared = await admission.value.prepare(async (resource: IAutoMovieExportResource): Promise<Uint8Array | null> =>
        resource.id === id ? glb : null);
      if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
      const output = prepared.value.write();
      assert.ok(output.success);
      const files: readonly IAutoMovieExportFile[] = output.value.files;
      await checkGltfFiles(files);
      const io: WebIO = new WebIO();
      const exported: Document =
        format === "glb"
          ? await io.readBinary(files[0]!.bytes)
          : await io.readJSON({
              json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
              resources: Object.fromEntries(
                files
                  .slice(1)
                  .map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] => [
                    file.name,
                    file.bytes,
                  ]),
              ),
            });
      const exportedMeshes = exported.getRoot().listMeshes();
      assert.equal(exportedMeshes.length, 1);
      const exportedPos = exportedMeshes[0]!.listPrimitives()[0]!.getAttribute("POSITION")!.getArray()!;
      assert.deepEqual(Array.from(exportedPos), [0, 0, 0, 2, 0, 0, 0, 3, 0]);
    },
  );

  test("resolves one external PNG for two independently writable shot directories", async (): Promise<void> => {
    const calls: string[] = [];
    const input: IAutoMovieExportAdmission = capture("gltf", (): void => { calls.push("release"); },
      { row: "first", premultiplied: false }, { repeated: true });
    const borrowed: Buffer = checker();
    const plan: Awaited<ReturnType<typeof input.prepare>> = await input.prepare(async (asset: IAutoMovieExportResource): Promise<Uint8Array> => {
      calls.push(asset.id);
      return borrowed;
    });
    assert.ok(plan.success, JSON.stringify(plan));
    borrowed.fill(0);
    const output: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(output.success);
    assert.deepEqual(calls, ["project/image.png", "release"]);
    const images: IAutoMovieExportFile[] = output.value.files.filter((file: IAutoMovieExportFile): boolean => file.mimeType === "image/png");
    assert.equal(images.length, 2);
    for (const [i, image] of images.entries()) {
      assert.ok(image.name.startsWith("shot-" + i + "/"));
      assert.deepEqual(Buffer.from(image.bytes), checker());
      image.bytes.fill(0);
    }
  });

  test.each(["before", "resolve", "reject"] as const)("stops on cancellation during %s and retains prior errors", async (when: string): Promise<void> => {
    const calls: string[] = [];
    const signal: { aborted: boolean } = { aborted: when === "before" };
    const input: IAutoMovieExportAdmission = capture("gltf", (): void => { calls.push("release"); throw new Error("cleanup"); },
      { row: "first", premultiplied: false }, { multiple: true });
    const plan: Awaited<ReturnType<typeof input.prepare>> = await input.prepare(async (asset: IAutoMovieExportResource): Promise<Uint8Array | null> => {
      calls.push(asset.id);
      if (calls.length === 1) return null;
      signal.aborted = true;
      if (when === "reject") throw new Error("interrupted");
      return checker();
    }, signal);
    input.dispose();
    assert.ok(!plan.success);
    assert.deepEqual(calls, when === "before" ? ["release"] : ["project/image.png", "project/j.png", "release"]);
    assert.deepEqual(plan.errors.map((error: IAutoMovieExportError): unknown[] => [error.kind, error.path, error.value]), [
      ...when === "before" ? [] : [["resource", "resources", "project/image.png"]],
      ["cancelled", "signal", null], ["resource", "source.release", null],
    ]);
  });

  test.each(["gltf", "glb"] as const)("validates %s after the resolver releases its bytes", async (format: "glb" | "gltf"): Promise<void> => {
    const bytes: Uint8Array = checker();
    let releases: number = 0;
    const input: IAutoMovieExportAdmission = capture(
      format, (): void => { ++releases; }, { row: "first", premultiplied: false },
    );
    assert.equal("sha256:" + createHash("sha256").update(bytes).digest("hex"), input.report.resources[0]!.digest);
    const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (): Promise<Uint8Array> => bytes);
    assert.ok(plan.success);
    assert.equal(plan.warnings, undefined);
    assert.equal(plan.value.report.activeCamera, "wide");
    bytes.fill(0);
    const result: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(result.success);
    assert.equal(releases, 1);
    const image: IAutoMovieExportFile | undefined = result.value.files.find((file: IAutoMovieExportFile): boolean =>
      file.mimeType === (format === "glb" ? "model/gltf-binary" : "image/png"),
    );
    assert.ok(image && Buffer.from(image.bytes).includes(checker()));
    await checkGltfFiles(result.value.files);
  });

  test.each(["image/webp", "image/jpeg", "throw"])(
    "writes the surface without its picture after a %s failure and releases its generation once",
    async (condition: string): Promise<void> => {
      const calls: string[] = [];
      const input: IAutoMovieExportAdmission = capture("glb", (): void => { calls.push("release"); },
        { row: "first", premultiplied: false },
        { mimeType: condition === "throw" ? "image/png" : condition },
      );
      const result: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (asset: IAutoMovieExportResource): Promise<Uint8Array> => {
        calls.push(asset.id);
        if (condition === "throw") throw new Error("reader disconnected");
        return checker();
      });
      input.dispose();
      assert.ok(result.success, JSON.stringify(result));
      const told: readonly IAutoMovieExportError[] = result.warnings ?? [];
      assert.equal(told[0]!.kind, condition === "throw" ? "resource" : "binding");
      assert.equal(told[0]!.value, "project/image.png");
      // The request requires a texture.
      assert.ok(told.some((error: IAutoMovieExportError): boolean =>
        error.kind === "loss" && error.path === "required" && error.value === "texture"));
      const read: string[] = condition === "image/webp" ? [] : ["project/image.png"];
      assert.deepEqual(calls, read);
      const output: ReturnType<typeof result.value.write> = result.value.write();
      assert.ok(output.success);
      assert.deepEqual(calls, [...read, "release"]);
      await checkGltfFiles(output.value.files);
      const doc: Document = await new WebIO().readBinary(output.value.files[0]!.bytes);
      assert.equal(doc.getRoot().listTextures().length, 0);
      assert.equal(doc.getRoot().listMeshes().length, 1);
    },
  );

  test("leaves out a finite camera with an unrepresentable projection and a light without a direction", async (): Promise<void> => {
    const calls: string[] = [];
    const input: IAutoMovieExportAdmission = capture("glb", (): void => { calls.push("release"); },
      { row: "first", premultiplied: false }, {
        request: { required: [] },
        stage(scene: IAutoMovieSceneDisplay): void {
          const camera: IAutoMovieCamera = scene.cameras[0]!;
          // All fields survive float32, but cot(yfov/2) and the depth offset do not.
          camera.fovY = 1e-38;
          scene.cameras.push({ ...camera, id: "deep", fovY: 60, near: 1e38, far: 2e38 });
          const light: IAutoMovieLight = scene.lights[0]!;
          light.color.r = 1.00000001;
          light.transform = { ...light.transform, rotation: { x: 0, y: 0, z: 0, w: 0 } };
        },
      });
    const result: Awaited<ReturnType<typeof input.prepare>> = await input.prepare(async (): Promise<Uint8Array> => {
      calls.push("resolve");
      return checker();
    });
    assert.deepEqual(findings(result), [
      ["camera.projection", "wide"], ["camera.projection", "deep"],
      ["light.transform", "key"], ["light.color", "key"],
    ]);
    assert.ok(result.success);
    assert.equal(result.value.report.activeCamera, undefined);
    const output: ReturnType<typeof result.value.write> = result.value.write();
    assert.ok(output.success);
    assert.deepEqual(calls, ["resolve", "release"]);
    await checkGltfFiles(output.value.files);
    const doc: Document = await new WebIO().readBinary(output.value.files[0]!.bytes);
    assert.equal(doc.getRoot().listCameras().length, 0);
    assert.equal(doc.getRoot().listMeshes().length, 1);
  });

  test("writes an orthographic camera, and the nearest plain form of a shift, a panorama and a patterned light", async (): Promise<void> => {
    const input: IAutoMovieExportAdmission = capture("gltf", (): void => {}, { row: "first", premultiplied: false }, {
      request: {
        required: [], allow: ["camera" as const, "light" as const].map((feature): IAutoMovieExportOptions.IGrant =>
          ({ feature, source: null, loss: "approximated" })),
      },
      stage(scene: IAutoMovieSceneDisplay): void {
        const camera: IAutoMovieCamera = scene.cameras[0]!;
        // An orthographic camera does not read its field of view.
        scene.cameras.push(
          { ...camera, id: "plan", fovY: Number.MIN_VALUE, projection: { type: "orthographic", height: 4 } },
          { ...camera, id: "tower", projection: { type: "perspective", shiftY: 0.25 } },
          { ...camera, id: "centred", projection: { type: "perspective", shiftX: 0, shiftY: 0 } },
          { ...camera, id: "sphere", projection: { type: "panorama" } },
          { ...camera, id: "none", projection: { type: "orthographic", height: Number.MIN_VALUE } },
        );
        const light: IAutoMovieLight = scene.lights[0]!;
        if (light.type !== "spot") throw new Error("Expected the spot witness.");
        light.distribution = { polar: [0, 90], shares: [[1, 0]] };
        light.picture = { halfAngle: 20, columns: 1, colors: [light.color] };
      },
    });
    const result: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (): Promise<Uint8Array> => checker());
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(findings(result), [
      ["camera.projection", "tower"], ["camera.projection", "sphere"], ["camera.projection", "none"],
      ["light.distribution", "key"], ["light.picture", "key"],
    ]);
    // Outcomes use source-address order. Camera nodes keep their order on the stage.
    assert.deepEqual(result.value.report.outcomes
      .filter(({ feature }: IAutoMovieExportOutcome): boolean => feature === "camera")
      .map(({ source, status, destination }: IAutoMovieExportOutcome): unknown[] => [source.at(-1), status, destination?.pointer]), [
      ["centred", "preserved", "/nodes/3"],
      ["plan", "preserved", "/nodes/1"],
      ["sphere", "approximated", "/nodes/4"],
      ["tower", "approximated", "/nodes/2"],
      ["wide", "preserved", "/nodes/0"],
    ]);
    const output: ReturnType<typeof result.value.write> = result.value.write();
    assert.ok(output.success);
    await checkGltfFiles(output.value.files);
    const { cameras }: { cameras: { type: string }[] } =
      JSON.parse(new TextDecoder().decode(output.value.files[0]!.bytes));
    const plain: object = {
      type: "perspective", perspective: { aspectRatio: 2, yfov: Math.PI / 2, znear: 0.1, zfar: 100 },
    };
    assert.deepEqual(cameras, [
      plain, { type: "orthographic", orthographic: { xmag: 4, ymag: 2, znear: 0.1, zfar: 100 } }, plain, plain, plain,
    ]);
  });

  test("tells collapsed frames and finite ranges that would become unlimited", async (): Promise<void> => {
    const calls: string[] = [];
    const input: IAutoMovieExportAdmission = capture("gltf", (): void => { calls.push("release"); },
      { row: "first", premultiplied: false }, {
        request: { required: [] },
        stage(scene: IAutoMovieSceneDisplay): void {
          const camera: IAutoMovieCamera = scene.cameras[0]!;
          camera.transform = structuredClone(camera.transform);
          camera.transform.scale.z = Number.MIN_VALUE;
          const light: IAutoMovieLight = scene.lights[0]!;
          if (light.type !== "spot") throw new Error("Expected the spot witness.");
          light.range = Number.MIN_VALUE;
          light.transform = structuredClone(light.transform);
          light.transform.translation.x = Number.MAX_VALUE;
          light.intensity = Number.MAX_VALUE;
        },
      });
    const result: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (): Promise<Uint8Array> => {
      calls.push("resolve");
      return checker();
    });
    assert.ok(result.success, JSON.stringify(result));
    result.value.dispose();
    assert.deepEqual(findings(result).map(([path]: [string, unknown]): string => path),
      ["camera.transform", "light.transform", "light.range", "light.intensity"]);
    assert.deepEqual(calls, ["resolve", "release"]);
  });

  test("orders independent camera and spotlight findings and still resolves the image", async (): Promise<void> => {
    let calls: number = 0;
    const input: IAutoMovieExportAdmission = capture("gltf", (): void => {}, { row: "first", premultiplied: false }, {
      request: {
        camera: "absent", required: [],
        target: { ...request.target, spotPenumbra: Number.EPSILON },
      },
      stage(scene: IAutoMovieSceneDisplay): void {
        const camera: IAutoMovieCamera = scene.cameras[0]!;
        camera.near = 1;
        camera.far = 1 + Number.EPSILON;
        scene.cameras.push({ ...camera, id: "tiny", fovY: Number.MIN_VALUE, far: 10 });
      },
    });
    const result: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (): Promise<Uint8Array> => {
      ++calls;
      return checker();
    });
    assert.ok(result.success, JSON.stringify(result));
    result.value.dispose();
    assert.deepEqual(findings(result), [
      ["camera", "absent"], ["camera.clip", "wide"], ["camera.fovY", "tiny"], ["spot", "key"],
    ]);
    assert.equal(calls, 1);
  });

  test("tells a missing camera aspect and spot transition and writes 16 to 9 and a narrow edge", async (): Promise<void> => {
    const told: IAutoMovieExportError[] = [];
    const input: IAutoMovieExportAdmission = capture("glb", (): void => {}, { row: "first", premultiplied: false }, {
      told,
      request: {
        aspectRatio: Number.MIN_VALUE, required: [],
        target: { ...request.target, spotPenumbra: undefined },
      },
    });
    assert.deepEqual(told.map((error: IAutoMovieExportError): string => error.path), ["aspectRatio", "target.spotPenumbra"]);
    const result: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (): Promise<Uint8Array> => checker());
    assert.ok(result.success, JSON.stringify(result));
    // Neither finding of the admission is told a second time.
    assert.equal(result.warnings, undefined);
    const output: ReturnType<typeof result.value.write> = result.value.write();
    assert.ok(output.success);
    await checkGltfFiles(output.value.files);
    const doc: Document = await new WebIO().readBinary(output.value.files[0]!.bytes);
    assert.ok(nclose(doc.getRoot().listCameras()[0]!.getAspectRatio()!, 16 / 9, 1e-12));
  });

  test("tells each unrepresented lighting and display effect without an omission grant", async (): Promise<void> => {
    const omitted: AutoMovieExportFeature[] = [
      "environment", "exposure", "shadow", "tone-mapping", "light",
    ];
    const told: AutoMovieExportFeature[] = [...omitted, "area-light"];
    for (const allowed of [false, true]) {
      const input: IAutoMovieExportAdmission = capture("gltf", (): void => {}, { row: "first", premultiplied: false }, {
        request: {
          required: ["camera"], target: { ...request.target, extensions: [], spotPenumbra: undefined },
          allow: allowed ? told.map((feature: AutoMovieExportFeature): IAutoMovieExportOptions.IGrant => ({
            feature, source: null, loss: feature === "area-light" ? "approximated" : "unsupported",
          })) : [],
        },
        stage(scene: IAutoMovieSceneDisplay): void {
          const key: IAutoMovieLight = scene.lights[0]!;
          scene.lights.push({
            id: "panel", type: "area", width: 1, height: 1, intensity: 1,
            transform: key.transform, color: key.color,
          });
          scene.environment = {
            image: null, background: key.color, intensity: 1, rotationDeg: 0,
            exposure: 2, toneMapping: "neutral", shadows: { enabled: true, type: "pcf" },
          };
        },
      });
      const result: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (): Promise<Uint8Array> => checker());
      assert.ok(result.success, JSON.stringify(result));
      assert.deepEqual(findings(result).map(([, value]: [string, unknown]): unknown => value), allowed ? [] : told);
      const report: IAutoMovieExportReport = result.value.report;
      const skipped: IAutoMovieExportOutcome[] = report.outcomes.filter((entry: IAutoMovieExportOutcome): boolean => entry.status === "unsupported");
      assert.deepEqual(skipped.map((entry: IAutoMovieExportOutcome): AutoMovieExportFeature => entry.feature), omitted);
      assert.ok(skipped.every((entry: IAutoMovieExportOutcome): boolean => entry.destination === null));
      const delivery: ReturnType<typeof result.value.write> = result.value.write();
      assert.ok(delivery.success);
      await checkGltfFiles(delivery.value.files);
    }
  });

  test("tells an unavailable image, a changed digest and an incompatible source orientation", async (): Promise<void> => {
    let releases: number = 0;
    function release(): void { ++releases; }
    const source: IAutoMovieExportResource.ITexture = { row: "first", premultiplied: false };
    for (const resolve of [undefined, async (): Promise<Uint8Array> => new Uint8Array(86)]) {
      const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> =
        await capture("gltf", release, source).prepare(resolve);
      assert.ok(plan.success, JSON.stringify(plan));
      plan.value.dispose();
      assert.deepEqual(findings(plan)[0], ["resources", "project/image.png"]);
    }
    const flipped: IAutoMovieExportAdmission = capture("glb", release, { ...source, row: "last" });
    let calls: number = 0;
    const turned: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await flipped.prepare(async (): Promise<Uint8Array> => {
      ++calls;
      return checker();
    });
    assert.ok(turned.success, JSON.stringify(turned));
    turned.value.dispose();
    assert.deepEqual(findings(turned)[0], ["material", "project/image.png"]);
    assert.equal(calls, 0);
    assert.equal(releases, 3);
  });

  test("disposal during resource resolution prevents any late publication", async (): Promise<void> => {
    let releases: number = 0;
    const input: IAutoMovieExportAdmission = capture(
      "glb", (): void => { ++releases; }, { row: "first", premultiplied: false },
    );
    const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await input.prepare(async (): Promise<Uint8Array> => {
      input.dispose();
      return checker();
    });
    assert.ok(!plan.success);
    assert.equal(plan.errors[0]!.kind, "revision");
    assert.equal(releases, 1);
  });
});
