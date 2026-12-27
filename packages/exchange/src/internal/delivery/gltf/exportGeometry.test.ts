import { AutoMovieGeometryPicture, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportDelivery,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSceneDisplay,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  type Accessor,
  type Document,
  type Material,
  type Mesh,
  type Node,
  type Primitive,
  type PrimitiveTarget,
  type TypedArray,
  type vec3,
  getBounds,
  WebIO,
} from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieExport, AutoMovieIngestGltf, type IAutoMovieGltfInspection } from "../../../index";
import { createExportModel } from "../../../internal/test/export/createExportModel";
import { checkGltfFiles } from "../../../internal/test/export/checkGltfFiles";

const request: IAutoMovieExportRequest = {
  type: "selection", scene: "street", revision: "r1", evaluation: { type: "rest" },
  placements: [{ id: "left", parts: null }, { id: "right", parts: null }],
  target: { format: "glb", recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
  allow: [{ feature: "geometry", loss: "approximated", source: null }],
  required: ["geometry"],
  budgets: [{ feature: "geometry", metric: "position-m", maximum: 0.000001, coverage: "sampled" }],
  limits: { captureBytes: 1000, outputBytes: 1000000, samples: 100 },
};

function transform(x: number, scale: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: scale, y: 1, z: 1 },
  };
}

function generation(): IAutoMovieExportSource.IGeneration {
  const model: IAutoMovieModel = createExportModel();
  model.parts[0]!.material = null;
  model.parts[0]!.transform = transform(1, 1);
  const stage: IAutoMovieSceneDisplay = {
    id: "street", name: null, cameras: [], lights: [],
    nodes: [
      { id: "left", model: model.id, transform: transform(-4, 1), pose: null, motion: null },
      { id: "right", model: model.id, transform: transform(2, 2), pose: null, motion: null },
    ],
  };
  return {
    revision: "r1", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
    models: [model], scenes: [stage], clips: [], resources: [], production: null, outcomes: [],
    release(): void {},
  };
}

function admit(
  input: IAutoMovieExportSource.IGeneration,
  selection: IAutoMovieExportRequest = request,
): IAutoMovieExportAdmission {
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    source: { acquire: (): IAutoMovieExportSource.IGeneration => input }, request: selection,
  });
  assert.ok(result.success);
  return result.value;
}

/** The files of an export that goes on with faults, and what it told of them. */
async function warned(
  input: IAutoMovieExportSource.IGeneration,
  selection: IAutoMovieExportRequest = request,
): Promise<{ files: readonly IAutoMovieExportFile[]; warnings: readonly IAutoMovieExportError[] }> {
  const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input, selection).prepare();
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const written: ReturnType<typeof prepared.value.write> = prepared.value.write();
  if (!written.success) assert.fail(JSON.stringify(written.errors));
  await checkGltfFiles(written.value.files);
  return { files: written.value.files, warnings: prepared.warnings ?? [] };
}

async function deliver(
  input: IAutoMovieExportSource.IGeneration,
  selection: IAutoMovieExportRequest = request,
): Promise<IAutoMovieExportDelivery> {
  const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input, selection).prepare();
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const result: ReturnType<typeof prepared.value.write> = prepared.value.write();
  assert.ok(result.success);
  assert.equal(result.value.files.reduce((sum: number, file: IAutoMovieExportFile): number =>
    sum + file.bytes.length, 0), prepared.value.bytes);
  await checkGltfFiles(result.value.files);
  return result.value;
}

describe("rest geometry delivery", (): void => {
  test.each(["glb", "gltf"] as const)("keeps the same curved wheel in the stage and a part selection in %s", async (format: "glb" | "gltf"): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const model: IAutoMovieModel = input.models[0]!;
    const body: IAutoMovieModelPart = model.parts[0]!;
    model.parts.push({
      ...body, id: "wheel", material: model.materials[0]!.id,
      geometry: { type: "primitive", shape: { type: "cylinder", radius: 1, height: 0.5 } },
    });
    const target: IAutoMovieExportRequest["target"] = { ...request.target, format };
    const stage: Node[] = await read({ ...request, target, type: "scene" });
    const selected: Node[] = await read({
      ...request, target, type: "selection", placements: [{ id: "right", parts: ["wheel"] }],
    });
    assert.equal(stage.length, 4);
    assert.equal(selected.length, 1);
    assert.equal(stage[1]!.getMesh(), stage[3]!.getMesh());
    for (const wheel of [stage[3]!, selected[0]!]) {
      // The right placement doubles X before translating by two metres.
      const bounds: ReturnType<typeof getBounds> = getBounds(wheel);
      for (const [i, value] of [...bounds.min, ...bounds.max].entries())
        assert.ok(nclose(value, [2, -0.25, -1, 6, 0.25, 1][i]!, 0));
      const surface: Primitive = wheel.getMesh()!.listPrimitives()[0]!;
      assert.ok(nclose(surface.getMaterial()!.getRoughnessFactor(), 0.6, 0));
      const positions: Accessor = surface.getAttribute("POSITION")!;
      const normals: Accessor = surface.getAttribute("NORMAL")!;
      const indices: Accessor = surface.getIndices()!;
      function vertex(stream: Accessor, offset: number): IAutoMovieVector3 {
        const [x, y, z]: vec3 = stream.getElement(indices.getScalar(offset), [0, 0, 0]);
        return { x, y, z };
      }
      let caps: number = 0;
      let sides: number = 0;
      for (let i: number = 0; i < indices.getCount(); i += 3) {
        const a: IAutoMovieVector3 = vertex(positions, i);
        const b: IAutoMovieVector3 = vertex(positions, i + 1);
        const c: IAutoMovieVector3 = vertex(positions, i + 2);
        const normal: IAutoMovieVector3 = vertex(normals, i);
        const face: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
        AutoMovieGeometryVector3.crossDifferenceInto(face, a, b, c);
        assert.ok(AutoMovieGeometryVector3.dot(face, normal) > 0);
        if (b.y === a.y && c.y === a.y) {
          ++caps;
          assert.ok(nclose(normal.y * a.y, 0.25, 0));
        } else {
          ++sides;
          // A unit radial normal and position each round once to FLOAT.
          assert.ok(nclose(Math.hypot(a.x, a.z), 1, 2 ** -23));
          assert.ok(nclose(Math.hypot(normal.x - a.x, normal.y, normal.z - a.z), 0, 2 ** -23));
        }
      }
      assert.ok(caps > 0 && sides > 0);
    }
    stage[1]!.setTranslation([0, 0, 0]);
    assert.ok(nclose(stage[3]!.getWorldTranslation()[0], 4, 0));

    async function read(options: IAutoMovieExportRequest): Promise<Node[]> {
      const { files }: IAutoMovieExportDelivery = await deliver(input, options);
      const io: WebIO = new WebIO();
      const doc: Document = format === "glb" ? await io.readBinary(files[0]!.bytes)
        : await io.readJSON({
            json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
            resources: { [files[1]!.name]: files[1]!.bytes },
          });
      return doc.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null);
    }
  });

  test.each(["placement", "part", "world"] as const)("delivers a collapsed %s frame and names its record", async (scope: "placement" | "part" | "world"): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const placement: IAutoMovieTransform = input.scenes[0]!.nodes[0]!.transform;
    const part: IAutoMovieTransform = input.models[0]!.parts[0]!.transform!;
    if (scope === "world") {
      // Both factors survive independently. Their product rounds to zero.
      placement.scale.x = 2 ** -80;
      part.scale.x = 2 ** -80;
    } else {
      // A quaternion of length zero has no direction. Any other length is divided out.
      (scope === "placement" ? placement : part).rotation = { x: 0, y: 0, z: 0, w: 0 };
    }
    const { files, warnings } = await warned(input);
    const paths: string[] = warnings.filter((error: IAutoMovieExportError): boolean => error.kind === "binding")
      .map((error: IAutoMovieExportError): string => error.path);
    // The part is one record of the model, which both placements show.
    assert.deepEqual(paths, [JSON.stringify(scope === "placement" ? ["scene", "street", "placement", "left"]
      : scope === "part" ? ["model", input.models[0]!.id, "part", "part-1"]
        : ["scene", "street", "placement", "left", "part", "part-1"])]);
    const document: Document = await new WebIO().readBinary(files[0]!.bytes);
    assert.equal(document.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null).length, 2);
  });

  test("keeps sparse, normal-only and empty channels editable across two placements", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const part: IAutoMovieModelPart = input.models[0]!.parts[0]!;
    const support: Uint32Array = Uint32Array.of(0, 3);
    const delta: Float32Array = Float32Array.of(0, 0, 0.25, 0, 0, 0.25);
    part.geometry = { type: "mesh", mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, -1, 0, 0],
      normals: null, indices: [0, 1, 2, 3, 4, 5], uvs: null, skin: null,
      targets: [
        { name: "speech/private", indices: support, positions: delta, normals: null },
        { name: "tip", indices: [1], positions: [0, 0, 0], normals: [0.125, 0, 0] },
        { name: "empty", indices: [], positions: [], normals: null },
      ],
    } };
    const output: IAutoMovieExportDelivery = await deliver({
      ...input,
      morphWeights: (_model: string, _part: string, placement: string | null): number[] => placement === "left" ? [0.5, 0.25, 0] : [0.125, 0, 0],
    });
    assert.deepEqual(support, Uint32Array.of(0, 3));
    assert.deepEqual(delta, Float32Array.of(0, 0, 0.25, 0, 0, 0.25));
    const bytes: Uint8Array<ArrayBuffer> = output.files[0]!.bytes;
    assert.ok(!new TextDecoder().decode(bytes).includes("speech/private"));
    const manifest: IAutoMovieExportOutcome[] = output.report.outcomes.filter((item: IAutoMovieExportOutcome): boolean => item.feature === "morph");
    assert.equal(manifest.length, 6);
    assert.ok(manifest.some((item: IAutoMovieExportOutcome): boolean => item.source.at(-1) === "speech/private" &&
      item.destination?.pointer === "/meshes/0/primitives/0/targets/0"));
    const doc: Document = await new WebIO().readBinary(bytes);
    const placements: Node[] = doc.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null);
    assert.deepEqual(placements.map((node: Node): number[] => node.getWeights()), [[0.5, 0.25, 0], [0.125, 0, 0]]);
    placements[0]!.setWeights([1, 0, 0]);
    assert.deepEqual(placements[1]!.getWeights(), [0.125, 0, 0]);
    const targets: PrimitiveTarget[] = doc.getRoot().listMeshes()[0]!.listPrimitives()[0]!.listTargets();
    assert.equal(targets.length, 3);
    const offsets: Float32Array = new Float32Array(18);
    offsets[11] = 0.25;
    offsets[2] = 0.25;
    assert.deepEqual(targets[0]!.getAttribute("POSITION")!.getArray(), offsets);
    assert.deepEqual(targets[0]!.getAttribute("NORMAL")!.getArray(), new Float32Array(18));
    assert.equal(targets[1]!.getAttribute("NORMAL")!.getArray()![3], 0.125);
    assert.deepEqual(targets[2]!.getAttribute("POSITION")!.getArray(), new Float32Array(18));
    // A default that the source does not state rests at zero.
    const short: Awaited<ReturnType<typeof warned>> = await warned({ ...input, morphWeights: (): number[] => [0, 1] });
    assert.equal(short.warnings[0]!.kind, "binding");
    const rest: Document = await new WebIO().readBinary(short.files[0]!.bytes);
    assert.deepEqual(rest.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null)
      .map((node: Node): number[] => node.getWeights()), [[0, 1, 0], [0, 1, 0]]);
  });

  test("gives one oriented glass shell its volume and an invalid encoded boundary none", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const model: IAutoMovieModel = input.models[0]!;
    const part: IAutoMovieModelPart = model.parts[0]!;
    const material: IAutoMovieMaterial = model.materials[0]!;
    part.material = material.id;
    material.transmission = 1;
    material.thickness = 0.25;
    const options: IAutoMovieExportRequest = {
      ...request, target: { ...request.target, extensions: ["KHR_materials_transmission", "KHR_materials_volume"] },
    };
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];
    const faces: number[] = [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3];
    // Duplicate render vertices at every face. Only exact position equality
    // closes the tetrahedron. The input's +/-0 must agree.
    const soup: number[] = faces.flatMap((index: number): number[] => positions.slice(3 * index, 3 * index + 3));
    soup[0] = -0;
    part.geometry = { type: "mesh", mesh: {
      positions: soup, normals: null, indices: null, skin: null, uvs: null,
    } };
    const valid: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input, options).prepare();
    assert.ok(valid.success);
    const written: ReturnType<typeof valid.value.write> = valid.value.write();
    assert.ok(written.success);
    await checkGltfFiles(written.value.files);
    assert.equal(volume(written.value.files), true);
    const crack: number[] = soup.slice();
    crack[0] = 1e-11;
    const collapsed: number[] = soup.slice();
    collapsed[3] = 1e-50;
    collapsed[4] = 0;
    const inward: number[] = faces.slice().reverse().flatMap((index: number): number[] =>
      positions.slice(3 * index, 3 * index + 3));
    for (const invalid of [inward, crack, collapsed, [...soup, ...soup], [...soup, ...soup.slice(0, 9)],
      [...soup, ...soup.map((v: number, i: number): number => i % 3 === 0 ? v + 2 : v)]]) {
      part.geometry.mesh.positions = invalid;
      const thin: Awaited<ReturnType<typeof warned>> = await warned(input, options);
      assert.ok(thin.warnings.some((entry: IAutoMovieExportError): boolean => entry.kind === "binding"));
      assert.equal(volume(thin.files), false);
    }

    function volume(files: readonly IAutoMovieExportFile[]): boolean {
      const text: string = new TextDecoder().decode(files[0]!.bytes);
      assert.ok(text.includes("KHR_materials_transmission"));
      return text.includes("KHR_materials_volume");
    }
  });

  test("keeps the V tilt across two coordinate-mirrored wheel faces", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const model: IAutoMovieModel = input.models[0]!;
    input.scenes[0]!.nodes[1]!.transform.scale.x = 1;
    model.images = [{
      id: "tilted", mimeType: "image/png",
      data: AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 1, height: 1, channels: 3, pixels: Uint8Array.of(128, 192, 240),
      }),
    }];
    model.materials[0]!.normalTexture = "tilted";
    model.materials[0]!.normalScale = 0.75;
    model.parts = [1, -1].map((side: number): IAutoMovieModel["parts"][number] => ({
      id: "wheel" + side, name: null, transform: null, material: model.materials[0]!.id,
      attachedBone: null, geometry: { type: "mesh", mesh: {
        positions: [side, 0, 0, side, 1, 0, side, 0, 1, side, -1, 0, side, 0, -1],
        normals: null, skin: null, uvs: [0.5, 0.5, 1, 0.5, 0.5, 1, 0, 0.5, 0.5, 0],
        indices: side > 0 ? [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]
          : [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4],
      } },
    }));
    const result: IAutoMovieExportDelivery = await deliver(input);
    const document: Document = await new WebIO().readBinary(result.files[0]!.bytes);
    const meshes: Mesh[] = document.getRoot().listMeshes();
    assert.equal(meshes.length, 2);
    for (const [index, mesh] of meshes.entries()) {
      const primitive: Primitive = mesh.listPrimitives()[0]!;
      const normals: TypedArray = primitive.getAttribute("NORMAL")!.getArray()!;
      const tangents: Accessor = primitive.getAttribute("TANGENT")!;
      const values: TypedArray = tangents.getArray()!;
      assert.equal(tangents.getType(), "VEC4");
      assert.equal(primitive.getMaterial()!.getNormalScale(), 0.75);
      for (let i: number = 0; i < 5; ++i) {
        assert.equal(normals[3 * i], index === 0 ? 1 : -1);
        assert.equal(values[4 * i + 1], 1);
        // Both charts increase V toward +Z despite opposite outward X normals.
        assert.equal(normals[3 * i]! * values[4 * i + 1]! * values[4 * i + 3]!, 1);
      }
    }
    input.scenes[0]!.nodes[1]!.transform.scale.x = 2;
    assert.ok((await warned(input)).warnings.some((entry: IAutoMovieExportError): boolean =>
      entry.kind === "loss" && entry.value === "material"));
  });

  test("reads shade and relief of a wall from its further coordinate sets", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const model: IAutoMovieModel = input.models[0]!;
    // Unequal scale would turn the frame of the relief and need its own permission.
    input.scenes[0]!.nodes[1]!.transform.scale.x = 1;
    model.images = [{
      id: "map", mimeType: "image/png",
      data: AutoMovieGeometryPicture.encodeAutoMoviePng({
        width: 1, height: 1, channels: 3, pixels: Uint8Array.of(128, 192, 240),
      }),
    }];
    model.materials[0]!.occlusionTexture = { asset: "map", texCoord: 1, colorSpace: "linear" };
    model.materials[0]!.normalTexture = { asset: "map", texCoord: 2, colorSpace: "linear" };
    const part: IAutoMovieModelPart = model.parts[0]!;
    part.material = model.materials[0]!.id;
    const own: number[] = [0, 0, 1, 0, 1, 1, 0, 1];
    const shade: number[] = [0, 0, 0.5, 0, 0.5, 0.5, 0, 0.5];
    // Turned by a quarter, so U of the relief runs along +Y of the wall.
    const relief: number[] = [0, 1, 0, 0, 1, 0, 1, 1];
    part.geometry = { type: "mesh", mesh: {
      positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], indices: [0, 1, 2, 0, 2, 3],
      normals: null, skin: null, uvs: own, moreUvs: [shade, relief],
    } };
    const result: IAutoMovieExportDelivery = await deliver(input);
    const document: Document = await new WebIO().readBinary(result.files[0]!.bytes);
    const primitive: Primitive = document.getRoot().listMeshes()[0]!.listPrimitives()[0]!;
    const set = (number: number): number[] => Array.from(primitive.getAttribute(`TEXCOORD_${number}`)!.getArray()!);
    const material: Material = primitive.getMaterial()!;
    assert.deepEqual(set(material.getOcclusionTextureInfo()!.getTexCoord()), shade);
    assert.deepEqual(set(material.getNormalTextureInfo()!.getTexCoord()), relief);
    // No texture reads the wall's own set, and it is still in the file.
    assert.deepEqual(set(2), own);
    const tangents: TypedArray = primitive.getAttribute("TANGENT")!.getArray()!;
    for (let i: number = 0; i < 4; ++i)
      assert.ok(nclose(tangents[4 * i + 1]!, 1, 1e-6));
    part.geometry.mesh.moreUvs = [shade];
    const lacking: Awaited<ReturnType<typeof warned>> = await warned(input);
    assert.ok(lacking.warnings.some((entry: IAutoMovieExportError): boolean => /UV set 2/u.test(entry.reason)));
    const plain: Material = (await new WebIO().readBinary(lacking.files[0]!.bytes)).getRoot().listMaterials()[0]!;
    assert.equal(plain.getNormalTexture(), null);
    assert.notEqual(plain.getOcclusionTexture(), null);
  });

  test("normalizes authored directions and distinguishes unused vertices from collapsed faces", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const part: IAutoMovieModelPart = input.models[0]!.parts[0]!;
    part.geometry = { type: "mesh", mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 0, 0],
      indices: [0, 1, 2], skin: null, normals: null, uvs: null,
    } };
    const output: IAutoMovieExportDelivery = await deliver(input);
    const doc: Document = await new WebIO().readBinary(output.files[0]!.bytes);
    const normals: Accessor = doc.getRoot().listMeshes()[0]!.listPrimitives()[0]!.getAttribute("NORMAL")!;
    assert.equal(normals.getCount(), 4);
    assert.equal(normals.getArray()![2], 1);
    part.geometry.mesh.indices = [0, 1, 3];
    const collapsed: Awaited<ReturnType<typeof warned>> = await warned(input);
    assert.ok(collapsed.warnings.some((entry: IAutoMovieExportError): boolean => entry.reason.includes("normal")));
    part.geometry.mesh.indices = [0, 1, 2];
    part.geometry.mesh.normals = [0.7071, 0.7071, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1];
    const normalized: IAutoMovieExportDelivery = await deliver(input);
    const evidence: IAutoMovieExportOutcome["evidence"][number] | undefined = normalized.report.outcomes.find((entry: IAutoMovieExportOutcome): boolean => entry.feature === "geometry")!
      .evidence.find((entry: IAutoMovieExportOutcome["evidence"][number]): boolean => entry.metric === "normal-component");
    assert.ok(evidence?.type === "measured");
    assert.equal(evidence.maximum, 11863283 / 16777216 - 0.7071);
  });

  test("reuses geometry without reusing a sibling model's material binding", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const first: IAutoMovieModel = input.models[0]!;
    first.parts[0]!.material = first.materials[0]!.id;
    const second: IAutoMovieModel = {
      ...first, id: "second",
      materials: [{ ...first.materials[0]!, metallic: 1 }],
    };
    input.scenes[0]!.nodes[1]!.model = second.id;
    const result: IAutoMovieExportDelivery = await deliver({ ...input, models: [second, first] });
    const doc: Document = await new WebIO().readBinary(result.files[0]!.bytes);
    const nodes: Node[] = doc.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null);
    const left: Primitive = nodes[0]!.getMesh()!.listPrimitives()[0]!;
    const right: Primitive = nodes[1]!.getMesh()!.listPrimitives()[0]!;
    assert.equal(left.getMaterial()!.getMetallicFactor(), 0);
    assert.equal(right.getMaterial()!.getMetallicFactor(), 1);
    assert.equal(left.getAttribute("POSITION"), right.getAttribute("POSITION"));
    const reordered: IAutoMovieExportDelivery = await deliver({ ...input, models: [first, second] });
    assert.deepEqual(reordered.files[0]!.bytes, result.files[0]!.bytes);
  });

  test("retains explicit selection order even when the stage is ordered differently", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    input.scenes[0]!.nodes.reverse();
    const result: IAutoMovieExportDelivery = await deliver(input);
    const doc: Document = await new WebIO().readBinary(result.files[0]!.bytes);
    assert.equal(doc.getRoot().listScenes()[0]!.listChildren()[0]!.getTranslation()[0], -4);
  });

  test("reports a required feature that the delivery does not hold", async (): Promise<void> => {
    const { warnings } = await warned(generation(), { ...request, required: ["animation"] });
    assert.ok(warnings.some((error: IAutoMovieExportError): boolean => error.kind === "loss" && error.value === "animation"));
  });

  test("keeps the capacity error or the completed files when source cleanup throws", async (): Promise<void> => {
    let releases: number = 0;
    const input: IAutoMovieExportSource.IGeneration = {
      ...generation(), release(): void { ++releases; throw new Error("release"); },
    };
    const rejected: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input, { ...request, limits: { ...request.limits, outputBytes: 1 } }).prepare();
    assert.ok(!rejected.success);
    assert.equal(rejected.errors[0]!.kind, "capacity");
    assert.equal(rejected.errors.at(-1)!.path, "source.release");
    const delivered: IAutoMovieExportDelivery = await deliver(input);
    assert.equal(delivered.cleanupError?.path, "source.release");
    assert.equal(releases, 2);
  });

  test("has nothing to write for a stage without a node", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    input.scenes[0]!.nodes.length = 0;
    const result: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input, { ...request, type: "scene", required: [] }).prepare();
    assert.ok(!result.success && result.errors.some((entry: IAutoMovieExportError): boolean => entry.path === "request"));
  });

  test("reconstructs an indexed fold and measures each local attribute separately", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    input.models[0]!.parts[0]!.geometry = {
      type: "mesh", mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 2],
        indices: [0, 1, 2, 1, 0, 3], skin: null, normals: null,
        colors: [0.3, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1],
        uvs: [0.1, 0, 1, 0, 0, 1, 1, 1],
      },
    };
    const result: IAutoMovieExportDelivery = await deliver(input);
    const document: Document = await new WebIO().readBinary(result.files[0]!.bytes);
    const primitive: Primitive = document.getRoot().listMeshes()[0]!.listPrimitives()[0]!;
    // The two faces have area ratio 1:2 and outward directions +Z and +Y.
    const n: number = 1 / Math.sqrt(5);
    assert.deepEqual(primitive.getAttribute("NORMAL")!.getArray(),
      new Float32Array([0, 2 * n, n, 0, 2 * n, n, 0, 0, 1, 0, 1, 0]));
    // Nearest binary32 fractions use a 24-bit significand.
    assert.equal(primitive.getAttribute("COLOR_0")!.getArray()![0], 10066330 / 33554432);
    const outcome: IAutoMovieExportOutcome = result.report.outcomes.find((entry: IAutoMovieExportOutcome): boolean => entry.feature === "geometry")!;
    assert.equal(outcome.status, "approximated");
    for (const [metric, residual] of [
      ["linear-rgb", 10066330 / 33554432 - 0.3],
      ["uv-component", 13421773 / 134217728 - 0.1],
      ["normal-component", 0],
    ] as const) {
      const measurement: IAutoMovieExportOutcome["evidence"][number] | undefined = outcome.evidence.find((entry: IAutoMovieExportOutcome["evidence"][number]): boolean => entry.metric === metric);
      assert.ok(measurement?.type === "measured");
      assert.equal(measurement.maximum, residual);
      assert.equal(measurement.bound, measurement.maximum);
    }
  });

  test.each(["gltf", "glb"] as const)("shares PNG content for independent material IDs in %s", async (format: "glb" | "gltf"): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const model: IAutoMovieModel = input.models[0]!;
    const data: string = AutoMovieGeometryPicture.encodeAutoMoviePng({
      width: 2, height: 2, channels: 4,
      pixels: Uint8Array.of(255, 0, 0, 127, 0, 255, 0, 128, 0, 0, 255, 255, 255, 255, 255, 0),
    });
    model.images = [{ id: "a/../x", mimeType: "image/png", data }, { id: "x", mimeType: "image/png", data }];
    model.materials[0]!.baseColorTexture = model.images[0]!.id;
    model.materials.push({ ...model.materials[0]!, id: "second", baseColorTexture: "x", opacity: 0.5 });
    const part: IAutoMovieModelPart = model.parts[0]!;
    part.material = model.materials[0]!.id;
    part.geometry = {
      type: "mesh", mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null,
        uvs: [0, 0, 1, 0, 0, 1], skin: null, indices: [0, 1, 2],
      },
    };
    model.parts.push({ ...part, id: "second", material: "second", transform: transform(2, 1) });
    const prepared: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input, { ...request, target: { ...request.target, format } }).prepare();
    assert.ok(prepared.success);
    const result: ReturnType<typeof prepared.value.write> = prepared.value.write();
    assert.ok(result.success);
    const files: readonly IAutoMovieExportFile[] = result.value.files;
    await checkGltfFiles(files);
    assert.equal(files.length, format === "glb" ? 1 : 3);
    const inspection: IAutoMovieGltfInspection = AutoMovieIngestGltf.inspect(files[0]!.bytes, {
      resolveResource: (uri: string): Uint8Array | null =>
        files.find((file: IAutoMovieExportFile): boolean => file.name === uri)?.bytes ?? null,
    });
    assert.equal(inspection.format, format);
    assert.equal(inspection.counts.meshes, 2);
    assert.deepEqual(inspection.resources, format === "glb" ? [] : [
      { uri: "image-0.png", kind: "image", byteLength: null },
      { uri: "scene.bin", kind: "buffer", byteLength: files[1]!.bytes.length },
    ]);
    assert.deepEqual(inspection.findings, []);
    if (format === "gltf") {
      const lacking: IAutoMovieGltfInspection = AutoMovieIngestGltf.inspect(files[0]!.bytes, {
        resolveResource: (uri: string): Uint8Array | null =>
          uri === "scene.bin" ? files[1]!.bytes : null,
      });
      assert.equal(lacking.counts.meshes, 2);
      assert.deepEqual(lacking.findings.map(({ path }): string => path), ["images[0].uri"]);
    }
    const io: WebIO = new WebIO();
    const doc: Document = format === "glb"
      ? await io.readBinary(files[0]!.bytes)
      : await io.readJSON({
          json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
          resources: { "scene.bin": files[1]!.bytes, "image-0.png": files[2]!.bytes },
        });
    assert.equal(doc.getRoot().listTextures().length, 1);
    assert.equal(doc.getRoot().listMaterials().length, 2);
    assert.equal(doc.getRoot().listMaterials()[1]!.getAlphaMode(), "BLEND");
    assert.equal(Buffer.from(doc.getRoot().listTextures()[0]!.getImage()!).toString("base64"), data);
  });

  test("reimports one mesh shared by two independent nested placements", async (): Promise<void> => {
    const result: IAutoMovieExportDelivery = await deliver(generation());
    // A plain surface has no skin, morph or driver to report.
    assert.deepEqual(new Set(result.report.outcomes.map(({ feature }: IAutoMovieExportOutcome): string => feature)),
      new Set(["hierarchy", "material", "geometry"]));
    const document: Document = await new WebIO().readBinary(result.files[0]!.bytes);
    const nodes: Node[] = document.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null);
    assert.equal(nodes.length, 2);
    assert.equal(nodes[0]!.getMesh(), nodes[1]!.getMesh());
    assert.equal(nodes[0]!.getWorldTranslation()[0], -3);
    assert.equal(nodes[1]!.getWorldTranslation()[0], 4);
    nodes[1]!.setTranslation([0, 0, 0]);
    assert.equal(nodes[0]!.getWorldTranslation()[0], -3);
    assert.equal(nodes[1]!.getWorldTranslation()[0], 2);
    const material: Material = document.getRoot().listMaterials()[0]!;
    assert.equal(material.getMetallicFactor(), 0);
    assert.equal(material.getRoughnessFactor(), 0.8);
    // The gray #808080 by the sRGB curve of IEC 61966-2-1.
    const [red, green, blue, alpha] = material.getBaseColorFactor();
    for (const channel of [red, green, blue]) assert.ok(nclose(channel, 0.2158605, 1e-6));
    assert.equal(alpha, 1);
  });

  test("delivers a sheet of smooth patches, and tells one that has none beside it", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    const model: IAutoMovieModel = input.models[0]!;
    const sheet = (patches: readonly number[]): IAutoMovieModelPart["geometry"] => ({
      type: "bicubic-atlas", topologyDomain: "leaf", tolerance: 1e-4, maxCells: 64, maxVertices: 4096,
      controls: Array.from({ length: 16 }, (_: unknown, at: number): IAutoMovieVector3 =>
        ({ x: (at % 4) / 3, y: 0, z: Math.floor(at / 4) / 3 })),
      patches: patches.map((id: number) =>
        ({ id: `leaf-${id}`, controlIds: Array.from({ length: 16 }, (_: unknown, at: number): number => at) })),
    });
    const [part]: IAutoMovieModelPart[] = model.parts;
    model.parts = [{ ...part!, id: "bare", geometry: sheet([]) }, { ...part!, id: "leaf", transform: null, geometry: sheet([0]) }];
    const { files, warnings } = await warned(input);
    assert.deepEqual(
      new Set(warnings.filter(({ kind }: IAutoMovieExportError): boolean => kind === "binding")
        .map(({ path }: IAutoMovieExportError): string => (JSON.parse(path) as string[]).at(-1)!)),
      new Set(["bare"]),
    );
    const document: Document = await new WebIO().readBinary(files[0]!.bytes);
    const [left]: Node[] = document.getRoot().listNodes().filter((node: Node): boolean => node.getMesh() !== null);
    assert.equal(document.getRoot().listMeshes().length, 1);
    // One metre square on the placement at -4.
    assert.deepEqual(getBounds(left!), { min: [-4, 0, 0], max: [-3, 0, 1] });
  });

  test("measures the position residual separately after each instance scale", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    input.models[0]!.parts[0]!.geometry = {
      type: "mesh",
      mesh: {
        positions: [0.1, 0, 0, 1, 0, 0, 0, 1, 0], normals: null,
        uvs: null, skin: null, indices: [0, 1, 2],
      },
    };
    const result: IAutoMovieExportDelivery = await deliver(input);
    const positions: IAutoMovieExportOutcome[] = result.report.outcomes.filter((item: IAutoMovieExportOutcome): boolean => item.feature === "geometry");
    const left: IAutoMovieExportOutcome["evidence"][number] = positions[0]!.evidence[0]!;
    const right: IAutoMovieExportOutcome["evidence"][number] = positions[1]!.evidence[0]!;
    assert.ok(left.type === "measured" && right.type === "measured");
    // 0.1 rounds to the nearest 24-bit significand at exponent -4.
    assert.equal(left.maximum, 13421773 / 134217728 - 0.1);
    assert.equal(right.maximum, left.maximum * 2);
    const continuous: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input, {
      ...request, budgets: [{ ...request.budgets[0]!, maximum: right.maximum, coverage: "continuous" }],
    }).prepare();
    assert.ok(continuous.success);
    continuous.value.dispose();
    const { warnings } = await warned(input, {
      ...request, budgets: [{ ...request.budgets[0]!, maximum: left.maximum }],
    });
    assert.equal(warnings.length, 1);
    assert.ok(warnings[0]!.path.includes("right"));
  });

  test("releases exactly once on transfer, cancellation and stale generation", async (): Promise<void> => {
    let releases: number = 0;
    let revision: string = "r1";
    const input: IAutoMovieExportSource.IGeneration = {
      ...generation(),
      get revision(): string { return revision; },
      release(): void { ++releases; },
    };
    const capture: IAutoMovieExportAdmission = admit(input);
    const first: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await capture.prepare();
    assert.ok(first.success);
    capture.dispose();
    assert.equal(releases, 0);
    assert.ok(!(await capture.prepare()).success);
    revision = "r2";
    assert.ok(!first.value.write().success);
    first.value.dispose();
    assert.equal(releases, 1);
    revision = "r1";
    const cancelled: IAutoMovieExportAdmission = admit(input);
    cancelled.dispose();
    assert.ok(!(await cancelled.prepare()).success);
    assert.equal(releases, 2);
    const final: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admit(input).prepare();
    assert.ok(final.success);
    assert.ok(final.value.write().success);
    assert.ok(!final.value.write().success);
    assert.equal(releases, 3);
  });

  test("reports a collapsed axis and preserves distinct UV seam vertices", async (): Promise<void> => {
    const input: IAutoMovieExportSource.IGeneration = generation();
    input.scenes[0]!.nodes[0]!.transform.scale.x = 0;
    assert.equal((await warned(input)).warnings[0]!.path, '["scene","street","placement","left"]');
    input.scenes[0]!.nodes[0]!.transform.scale.x = 1;
    input.models[0]!.parts[0]!.geometry = {
      type: "mesh",
      mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, -1, 0, 0],
        normals: null, uvs: [0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 0],
        skin: null, indices: null,
      },
    };
    const result: IAutoMovieExportDelivery = await deliver(input);
    const document: Document = await new WebIO().readBinary(result.files[0]!.bytes);
    const primitive: Primitive = document.getRoot().listMeshes()[0]!.listPrimitives()[0]!;
    assert.equal(primitive.getAttribute("POSITION")!.getCount(), 6);
    assert.equal(primitive.getAttribute("TEXCOORD_0")!.getArray()![6], 1);
    assert.equal(primitive.getAttribute("TEXCOORD_0")!.getArray()![0], 0);
  });
});
