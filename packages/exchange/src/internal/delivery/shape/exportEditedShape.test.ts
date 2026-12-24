import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportFile,
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import { type Document, type Node, type Primitive, type Skin, WebIO } from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";
import { createExportModel } from "../../test/export/createExportModel";
import { evaluateGltfSkin } from "../../test/export/evaluateGltfSkin";

function rest(x: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  };
}

function edit(): AutoMovieExport.IShape {
  const model: IAutoMovieModel = createExportModel();
  model.skeleton = { id: "body", bones: [
    { bone: "hips", parent: null, rest: rest(0), constraint: null },
    { bone: "spine", parent: "hips", rest: rest(1), constraint: null },
  ] };
  model.parts[0]!.geometry = { type: "mesh", mesh: {
    positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
    normals: null, uvs: null, indices: [0, 1, 2, 0, 2, 3],
    skin: {
      joints: ["hips", "spine"],
      boneIndices: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    },
    targets: [
      { name: "speech", positions: [0.25, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], normals: null },
      { name: "bend", positions: [0, 0, 0], normals: [0.125, 0, 0], indices: [0],
        driver: { factors: [{ type: "joint", bone: "spine", axis: "flexion", curve: { points: [{ source: 0, output: 0 }] } }] } },
      { name: "corner", positions: [0, 0.25, 0], normals: null, indices: [3] },
    ],
  } };
  return {
    revision: "edit-1", model, parts: [{ id: "part-1", vertices: null }], captureBytes: 4096,
    weights: Float64Array.of(0.5, 0.25, 0),
    frame: {
      positions: Float64Array.of(0, 0, 0, 2, 0, 0, 2, 3, 0, 0, 3, 0),
      normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1),
      restTransforms: { hips: rest(1), spine: rest(2) },
      restFrames: { spine: { flexion: { sign: -1, neutral: 15 } } },
      morphDeltas: [
        { name: "speech", positions: Float32Array.of(0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0), normals: null, indices: null },
        { name: "bend", positions: new Float32Array(3), normals: Float32Array.of(0.25, 0, 0), indices: Uint32Array.of(0) },
        { name: "corner", positions: Float32Array.of(0, 0.5, 0), normals: null, indices: Uint32Array.of(3) },
      ],
    },
  };
}

function mesh(model: IAutoMovieModel, index: number = 0): IAutoMovieMesh {
  const { geometry }: IAutoMovieModel["parts"][number] = model.parts[index]!;
  assert.equal(geometry.type, "mesh");
  return geometry.mesh;
}

function capture(props: AutoMovieExport.IShape): AutoMovieExport.ICapturedShape {
  const result: ReturnType<typeof AutoMovieExport.captureShape> = AutoMovieExport.captureShape(props);
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.warnings, undefined);
  return result.value;
}

/** Capture an edit that does not fit its template, with the path of each finding. */
function settle(props: AutoMovieExport.IShape): { shape: AutoMovieExport.ICapturedShape; paths: string[] } {
  const result: ReturnType<typeof AutoMovieExport.captureShape> = AutoMovieExport.captureShape(props);
  assert.ok(result.success, JSON.stringify(result));
  return {
    shape: result.value,
    paths: (result.warnings ?? []).map((error: IAutoMovieExportError): string => error.path),
  };
}

function prepare(
  shape: AutoMovieExport.ICapturedShape,
  format: "glb" | "gltf",
  allow: readonly IAutoMovieExportOptions.IGrant[] = [],
  driver: boolean = true,
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: {
      type: "model", model: shape.model.id, revision: shape.revision, evaluation: { type: "rest" },
      target: { format, extensions: [], influences: 4, recipient: "glTF Transform 4.5" },
      required: ["skin", "morph"], budgets: [],
      allow: [...(driver ? [{ feature: "driver", loss: "unsupported", source: null } as const] : []), ...allow],
      limits: { outputBytes: 100000, captureBytes: shape.captureBytes, samples: 10 },
    },
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: shape.revision, basis: "right-handed-y-up", metersPerUnit: 1,
      captureBytes: shape.captureBytes, models: [shape.model],
      morphWeights: (): Float64Array => shape.weights,
      clips: [], production: null, resources: [], outcomes: [], scenes: [], release(): void {},
    }) },
  });
  assert.ok(result.success, JSON.stringify(result));
  assert.equal(result.warnings, undefined);
  return result.value.prepare();
}

/** Declared reimport bound in metres: float32 storage of coordinates near 2 m. */
const BOUND: number = 1e-6;

function lift(y: number): IAutoMovieTransform {
  return {
    translation: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  };
}

/**
 * A synthetic five-joint humanoid column with two skinned parts sharing a
 * neck seam. The edit lengthens the neck by 0.125 m, moves the four upper
 * master vertices with it and opens the jaw halfway through sparse speech.
 * A sparse normal-only neck corrective stays driven by neck flexion.
 */
function humanoid(): AutoMovieExport.IShape {
  const model: IAutoMovieModel = createExportModel();
  const driver: IAutoMovieMeshMorphTarget["driver"] = {
    factors: [
      {
        type: "joint",
        bone: "neck", axis: "flexion", curve: { points: [{ source: 0, output: 0 }] },
      },
    ],
  };
  model.skeleton = { id: "body", bones: [
    { bone: "hips", parent: null, rest: lift(1), constraint: null },
    { bone: "spine", parent: "hips", rest: lift(0.25), constraint: null },
    { bone: "chest", parent: "spine", rest: lift(0.25), constraint: null },
    { bone: "neck", parent: "chest", rest: lift(0.25), constraint: null },
    { bone: "head", parent: "neck", rest: lift(0.125), constraint: null },
  ] };
  const part: IAutoMovieModel["parts"][number] = model.parts[0]!;
  model.parts = [
    { ...part, id: "torso", geometry: { type: "mesh", mesh: {
      positions: [-0.25, 1, 0, 0.25, 1, 0, 0.25, 1.625, 0, -0.25, 1.625, 0],
      normals: null, uvs: null, indices: [0, 1, 2, 0, 2, 3],
      skin: {
        joints: ["hips", "neck"],
        boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      },
      targets: [
        { name: "speech", positions: [], normals: null, indices: [] },
        { name: "neckBend", positions: [0, 0, 0, 0, 0, 0], normals: [0.125, 0, 0, 0.125, 0, 0], indices: [2, 3], driver },
      ],
    } } },
    { ...part, id: "head", geometry: { type: "mesh", mesh: {
      positions: [0.25, 1.625, 0, -0.25, 1.625, 0, 0.25, 2.125, 0, -0.25, 2.125, 0],
      normals: null, uvs: null, indices: [0, 2, 1, 1, 2, 3],
      skin: {
        joints: ["neck", "head"],
        boneIndices: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
        weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      },
      targets: [
        { name: "speech", positions: [0, -0.125, 0, 0, -0.125, 0], normals: null, indices: [2, 3] },
        { name: "neckBend", positions: [0, 0, 0, 0, 0, 0], normals: [0.125, 0, 0, 0.125, 0, 0], indices: [0, 1], driver },
      ],
    } } },
  ];
  return {
    revision: "humanoid-1", model, captureBytes: 1 << 16, weights: Float64Array.of(0.5, 0),
    parts: [{ id: "torso", vertices: Uint32Array.of(0, 1, 2, 3) }, { id: "head", vertices: Uint32Array.of(2, 3, 4, 5) }],
    frame: {
      positions: Float64Array.of(-0.25, 1, 0, 0.25, 1, 0, 0.25, 1.75, 0, -0.25, 1.75, 0, 0.25, 2.25, 0, -0.25, 2.25, 0),
      normals: Float64Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1),
      restTransforms: { neck: lift(0.375) },
      morphDeltas: [
        { name: "speech", positions: Float32Array.of(0, -0.125, 0, 0, -0.125, 0), normals: null, indices: Uint32Array.of(4, 5) },
        { name: "neckBend", positions: new Float32Array(6), normals: Float32Array.of(0.125, 0, 0, 0.125, 0, 0), indices: Uint32Array.of(2, 3) },
      ],
    },
  };
}

async function reopen(files: readonly IAutoMovieExportFile[], format: "glb" | "gltf"): Promise<Document> {
  const io: WebIO = new WebIO();
  if (format === "glb") return io.readBinary(files[0]!.bytes);
  return io.readJSON({
    json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
    resources: Object.fromEntries(files.slice(1).map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] =>
      [file.name, new Uint8Array(file.bytes)])),
  });
}

/** Largest absolute deviation, asserted against the declared bound. */
function near(actual: Float64Array, expected: ArrayLike<number>, label: string): void {
  assert.equal(actual.length, expected.length, label);
  const error: number = Math.max(...Array.from(expected, (value: number, index: number): number =>
    Math.abs(actual[index]! - value)));
  assert.ok(error <= BOUND, `${label}: ${error} m exceeds ${BOUND} m`);
}

describe("edited humanoid reimport", (): void => {
  for (const format of ["glb", "gltf"] as const)
    test(`drives a joint and an expression independently in ${format}`, async (): Promise<void> => {
      const props: AutoMovieExport.IShape = humanoid();
      const shape: AutoMovieExport.ICapturedShape = capture(props);
      // The producer reuses its frame for the next edit before delivery reads anything.
      props.frame.positions.fill(9);
      props.frame.morphDeltas![0]!.positions.fill(9);
      props.frame.morphDeltas![1]!.normals!.fill(9);
      props.frame.restTransforms!.neck!.translation.y = 9;
      (props.weights as Float64Array).fill(1);
      const ungranted: Awaited<ReturnType<typeof prepare>> = await prepare(shape, format, [], false);
      assert.ok(ungranted.success, JSON.stringify(ungranted));
      ungranted.value.dispose();
      // Each part's driven corrective is told at its own location, in path order.
      assert.deepEqual((ungranted.warnings ?? []).map((error: IAutoMovieExportError): unknown[] =>
        [error.value, ["torso", "head"].filter((part: string): boolean => error.path.includes(part))]),
      [["driver", ["head"]], ["driver", ["torso"]]]);
      const prepared: Awaited<ReturnType<typeof prepare>> = await prepare(shape, format);
      assert.ok(prepared.success, JSON.stringify(prepared));
      assert.equal(prepared.warnings, undefined);
      const { outcomes } = prepared.value.report;
      const delivery: ReturnType<typeof prepared.value.write> = prepared.value.write();
      assert.ok(delivery.success);
      await checkGltfFiles(delivery.value.files);
      const document: Document = await reopen(delivery.value.files, format);
      prepared.value.dispose();

      // Resolve joints and targets only through the report, never through names or extras.
      const nodes: Node[] = document.getRoot().listNodes();
      const meshes: ReturnType<ReturnType<Document["getRoot"]>["listMeshes"]> = document.getRoot().listMeshes();
      for (const item of meshes) item.setExtras({});
      for (const item of nodes) item.setName("");
      const joint: (bone: string) => Node = (bone: string): Node => {
        const pointer: string = outcomes.find((outcome: IAutoMovieExportOutcome): boolean =>
          outcome.feature === "hierarchy" && outcome.source.at(-2) === "joint" && outcome.source.at(-1) === bone,
        )!.destination!.pointer;
        return nodes[Number(/^\/nodes\/(\d+)$/.exec(pointer)![1])]!;
      };
      const slot: (part: string, target: string) => [Node, number] = (part: string, target: string): [Node, number] => {
        const pointer: string = outcomes.find((outcome: IAutoMovieExportOutcome): boolean =>
          outcome.feature === "morph" && outcome.source.includes(part) && outcome.source.at(-1) === target,
        )!.destination!.pointer;
        const [, mesh, index] = /^\/meshes\/(\d+)\/primitives\/0\/targets\/(\d+)$/.exec(pointer)!;
        const node: Node = nodes.find((item: Node): boolean => item.getMesh() === meshes[Number(mesh)])!;
        return [node, Number(index)];
      };
      const [torso, torsoSpeech] = slot("torso", "speech");
      const [head, headSpeech] = slot("head", "speech");
      const [, bend] = slot("torso", "neckBend");
      assert.deepEqual([torsoSpeech, headSpeech, bend, slot("head", "neckBend")[1]], [0, 0, 1, 1]);
      assert.deepEqual(torso.getWeights(), [0.5, 0]);
      assert.deepEqual(head.getWeights(), [0.5, 0]);

      // The normal-only corrective keeps its sparse support and no position delta.
      const corrective: Primitive = torso.getMesh()!.listPrimitives()[0]!;
      assert.deepEqual(Array.from(corrective.listTargets()[bend]!.getAttribute("NORMAL")!.getArray()!),
        [0, 0, 0, 0, 0, 0, 0.125, 0, 0, 0.125, 0, 0]);
      const offsets: ArrayLike<number> = corrective.listTargets()[bend]!.getAttribute("POSITION")?.getArray() ?? [];
      assert.ok(Array.from(offsets).every((value: number): boolean => value === 0));

      // Edited rest with the captured half-open jaw; the seam closes exactly.
      const torsoRest: number[] = [-0.25, 1, 0, 0.25, 1, 0, 0.25, 1.75, 0, -0.25, 1.75, 0];
      const headRest: number[] = [0.25, 1.75, 0, -0.25, 1.75, 0, 0.25, 2.1875, 0, -0.25, 2.1875, 0];
      near(evaluateGltfSkin(torso), torsoRest, "torso rest");
      near(evaluateGltfSkin(head), headRest, "head rest");
      assert.deepEqual(Array.from(joint("head").getWorldTranslation()), [0, 2, 0]);

      // Turn the edited neck a quarter about +Z around its pivot at y = 1.875.
      const neck: Node = joint("neck");
      neck.setRotation([0, 0, Math.SQRT1_2, Math.SQRT1_2]);
      const turn: (points: readonly number[]) => number[] = (points: readonly number[]): number[] =>
        points.flatMap((value: number, index: number): number[] => index % 3 ? [] :
          [1.875 - points[index + 1]!, 1.875 + value, points[index + 2]!]);
      near(evaluateGltfSkin(torso), [...torsoRest.slice(0, 6), ...turn(torsoRest.slice(6))], "torso turned");
      near(evaluateGltfSkin(head), turn(headRest), "head turned");
      assert.deepEqual(head.getWeights(), [0.5, 0]);

      // Restore the joint, then close the jaw fully and fire the corrective alone.
      neck.setRotation([0, 0, 0, 1]);
      head.setWeights([1, 0]);
      torso.setWeights([1, 1]);
      near(evaluateGltfSkin(torso), torsoRest, "torso expression");
      near(evaluateGltfSkin(head), [...headRest.slice(0, 6), 0.25, 2.125, 0, -0.25, 2.125, 0], "head expression");
      assert.deepEqual(Array.from(neck.getWorldTranslation()), [0, 1.875, 0]);
    });

  for (const format of ["glb", "gltf"] as const)
    test(`reproduces the unedited template as neutral identity in ${format}`, async (): Promise<void> => {
      const props: AutoMovieExport.IShape = humanoid();
      const master: Float64Array = Float64Array.of(
        -0.25, 1, 0, 0.25, 1, 0, 0.25, 1.625, 0, -0.25, 1.625, 0, 0.25, 2.125, 0, -0.25, 2.125, 0);
      const shape: AutoMovieExport.ICapturedShape = capture({
        ...props, weights: [0, 0], frame: { positions: master, normals: props.frame.normals,
          morphDeltas: props.frame.morphDeltas },
      });
      assert.equal(shape.model.skeleton, props.model.skeleton);
      const prepared: Awaited<ReturnType<typeof prepare>> = await prepare(shape, format);
      assert.ok(prepared.success, JSON.stringify(prepared));
      const delivery: ReturnType<typeof prepared.value.write> = prepared.value.write();
      assert.ok(delivery.success);
      const document: Document = await reopen(delivery.value.files, format);
      prepared.value.dispose();
      const skinned: Node[] = document.getRoot().listNodes().filter((item: Node): boolean => !!item.getSkin());
      assert.equal(skinned.length, 2);
      for (const [index, node] of skinned.entries())
        near(evaluateGltfSkin(node), mesh(props.model, index).positions, `neutral ${index}`);
    });
});

describe("committed rest shape", (): void => {
  for (const format of ["glb", "gltf"] as const)
    test(`isolates two simultaneous edits from the next frame in ${format}`, async (): Promise<void> => {
      const props: AutoMovieExport.IShape = edit();
      const template: IAutoMovieModel = structuredClone(props.model);
      const first: AutoMovieExport.ICapturedShape = capture(props);
      const { frame }: AutoMovieExport.IShape = props;
      frame.positions[3] = 5;
      frame.normals[2] = -1;
      frame.restTransforms!.spine!.translation.x = 4;
      frame.restFrames!.spine!.flexion!.neutral = 30;
      frame.morphDeltas![0]!.positions[0] = 1;
      frame.morphDeltas![1]!.indices![0] = 1;
      frame.morphDeltas![1]!.normals![0] = 1;
      assert.ok(props.weights instanceof Float64Array);
      props.weights[0] = 1;
      const second: AutoMovieExport.ICapturedShape = capture({ ...props, revision: "edit-2" });
      assert.equal(second.model.skeleton!.bones[1]!.rest.translation.x, 4);
      assert.equal(mesh(second.model).positions[3], 5);
      assert.equal(first.restFrames.spine!.flexion!.neutral, 15);
      assert.equal(first.weights[0], 0.5);
      assert.equal(mesh(first.model).skin, mesh(props.model).skin);
      assert.deepEqual(props.model, template);
      const preview: Awaited<ReturnType<typeof prepare>> = await prepare(first, format);
      assert.ok(preview.success, JSON.stringify(preview));
      const morphs: IAutoMovieExportOutcome[] = preview.value.report.outcomes.filter(
        (outcome: IAutoMovieExportOutcome): boolean => outcome.feature === "morph",
      );
      assert.deepEqual(morphs.map((entry: IAutoMovieExportOutcome): string =>
        entry.source.at(-1)! + "=" + entry.destination!.pointer), [
        "bend=/meshes/0/primitives/0/targets/1", "corner=/meshes/0/primitives/0/targets/2",
        "speech=/meshes/0/primitives/0/targets/0",
      ]);
      const delivery: ReturnType<typeof preview.value.write> = preview.value.write();
      assert.ok(delivery.success);
      const files: readonly IAutoMovieExportFile[] = delivery.value.files;
      await checkGltfFiles(files);
      const io: WebIO = new WebIO();
      const document: Document = format === "glb" ? await io.readBinary(files[0]!.bytes) : await io.readJSON({
        json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
        resources: { "scene.bin": files[1]!.bytes },
      });
      const node: Node = document.getRoot().listNodes().find((item: Node): boolean => !!item.getMesh())!;
      const primitive: Primitive = node.getMesh()!.listPrimitives()[0]!;
      const skin: Skin = node.getSkin()!;
      assert.deepEqual(node.getWeights(), [0.5, 0.25, 0]);
      assert.deepEqual(Array.from(primitive.getAttribute("POSITION")!.getArray()!), [0, 0, 0, 2, 0, 0, 2, 3, 0, 0, 3, 0]);
      assert.equal(primitive.getAttribute("NORMAL")!.getArray()![2], 1);
      assert.equal(primitive.listTargets()[1]!.getAttribute("NORMAL")!.getArray()![0], 0.25);
      assert.equal(primitive.listTargets()[1]!.getAttribute("POSITION")!.getArray()![0], 0);
      const joint: Node = skin.listJoints()[1]!;
      const inverse: number = skin.getInverseBindMatrices()!.getArray()![16 + 12]!;
      assert.equal(inverse, -3);
      const x: () => number = (): number => joint.getWorldTranslation()[0] + inverse +
        node.getWeights()[0]! * primitive.listTargets()[0]!.getAttribute("POSITION")!.getArray()![0]!;
      // The origin is fully bound to the spine. These translations and weights are exact dyadics.
      assert.equal(x(), 0.25);
      joint.setTranslation([3, 0, 0]);
      assert.equal(x(), 1.25);
      node.setWeights([0, 0.25, 0]);
      assert.equal(x(), 1);
    });

  test("scatters seam aliases and preserves an empty regional channel", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const piece: IAutoMovieMesh = mesh(props.model);
    const region: IAutoMovieMesh = { ...piece, positions: new Array<number>(18).fill(0),
      normals: null, skin: null, indices: null };
    props.model.parts.push({ ...props.model.parts[0]!, id: "region", geometry: { type: "mesh", mesh: region } });
    const vertices: Uint32Array = Uint32Array.of(1, 2, 0, 0, 1, 2);
    const result: AutoMovieExport.ICapturedShape = capture({
      ...props, parts: [...props.parts, { id: "region", vertices }],
    });
    vertices.fill(3);
    const local: IAutoMovieMesh = mesh(result.model, 1);
    assert.deepEqual(local.positions, [2, 0, 0, 2, 3, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 2, 3, 0]);
    assert.equal(local.targets![0]!.positions[6], 0.5);
    assert.equal(local.targets![0]!.positions[9], 0.5);
    assert.deepEqual(local.targets![1]!.indices, Uint32Array.of(2, 3));
    assert.deepEqual(local.targets![1]!.normals, Float32Array.of(0.25, 0, 0, 0.25, 0, 0));
    assert.deepEqual(local.targets![2]!.indices, new Uint32Array(0));
    assert.equal(local.targets![2]!.positions.length, 0);
  });

  test("preflights the exact byte boundary before reading weights", (): void => {
    const props: AutoMovieExport.IShape = edit();
    // 4 position/normal pairs, 3 weights, 2 TRS, 1 clinical axis, 4 dense delta rows, 2 sparse rows.
    const bytes: number = 192 + 24 + 160 + 16 + 48 + 28 + 16;
    assert.equal(capture({ ...props, captureBytes: bytes }).captureBytes, bytes);
    const result: ReturnType<typeof AutoMovieExport.captureShape> = AutoMovieExport.captureShape({
      ...props, captureBytes: bytes - 1,
      weights: { length: 3, get 0(): number { throw new Error("oversized capture read scalar inputs"); } },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((error: IAutoMovieExportError): string => error.kind), ["capacity"]);
  });

  test("keeps the template where correspondences, channels and joints do not fit it", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const { shape, paths } = settle({
      ...props, revision: "", weights: [], parts: [{ id: "part-1", vertices: Uint32Array.of(0, 1, 2, 4) }],
      frame: { ...props.frame, restTransforms: { head: rest(1) }, restFrames: { spine: { twist: { sign: 0 as 1, neutral: 0 } } } },
    });
    assert.deepEqual(paths, ["revision", "weights", "frame.restTransforms", "frame.restFrames", "parts[0].vertices"]);
    assert.equal(mesh(shape.model), mesh(props.model));
    assert.deepEqual(shape.model.skeleton, props.model.skeleton);
    assert.deepEqual(shape.weights, new Float64Array(3));
    assert.deepEqual(shape.restFrames, { spine: {} });
    props.frame.positions[0] = Number.MAX_VALUE;
    props.frame.morphDeltas![1]!.normals![0] = NaN;
    const unfit: ReturnType<typeof settle> = settle(props);
    assert.deepEqual(unfit.paths, ["frame.positions", "frame.morphDeltas[1].normals"]);
    // The one part uses the vertex without a position, so its shape stays the template's.
    assert.equal(mesh(unfit.shape.model), mesh(props.model));
    assert.equal(unfit.shape.model.skeleton!.bones[1]!.rest.translation.x, 2);
  });

  test("reads the scalar defaults once, in target order", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const reads: number[] = [];
    const weights: ArrayLike<number> = {
      length: 3,
      get 0(): number { reads.push(0); return 0.5; },
      get 1(): number { reads.push(1); return 0.25; },
      get 2(): number { reads.push(2); return 0; },
    };
    const result: AutoMovieExport.ICapturedShape = capture({ ...props, weights });
    assert.deepEqual(reads, [0, 1, 2]);
    assert.deepEqual(result.weights, Float64Array.of(0.5, 0.25, 0));
  });

  test("leaves lazy prepared attributes intact on edited and unedited parts", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const source: IAutoMovieMesh = mesh(props.model);
    const sibling: IAutoMovieMesh = { ...source, skin: null };
    props.model.parts.push({ ...props.model.parts[0]!, id: "sibling", geometry: { type: "mesh", mesh: sibling } });
    const positions: Float32Array = new Float32Array(source.positions);
    const normals: Float32Array = new Float32Array(props.frame.normals);
    const indices: Uint16Array = new Uint16Array(source.indices!);
    const uvs: Float32Array = Float32Array.of(0, 0, 1, 0, 1, 1, 0, 1);
    const key: symbol = Symbol.for("automovie.preparedMeshBuffers");
    for (const part of [source, sibling]) {
      Object.defineProperty(part, key, { value: { positions, normals, indices, uvs } });
      for (const field of ["positions", "normals", "indices", "uvs"])
        Object.defineProperty(part, field, {
          enumerable: true,
          get(): never { throw new Error("materialized template " + field); },
        });
    }
    // Only the edited positions and normals are copied, as without prepared arrays.
    const bytes: number = 484;
    const shape: AutoMovieExport.ICapturedShape = capture({ ...props, captureBytes: bytes });
    assert.equal(shape.captureBytes, bytes);
    assert.equal(mesh(shape.model).positions[3], 2);
    assert.equal(mesh(shape.model, 1).positions[3], 1);
    assert.equal(mesh(shape.model).indices, indices);
    assert.equal(mesh(shape.model, 1).uvs, uvs);
    assert.deepEqual(Reflect.get(source, key), { positions, normals, indices, uvs });
    assert.ok(Object.getOwnPropertyDescriptor(sibling, "positions")!.get);
  });

  for (const problem of ["rotation", "scale", "translation"] as const)
    test(`keeps the template's joint for an unrepresentable rest ${problem}`, (): void => {
      const props: AutoMovieExport.IShape = edit();
      const transform: IAutoMovieTransform = rest(0);
      if (problem === "rotation") transform.rotation.w = 2;
      else if (problem === "scale") transform.scale.y = 0;
      else transform.translation.z = Number.MAX_VALUE;
      const result: ReturnType<typeof AutoMovieExport.captureShape> = AutoMovieExport.captureShape({
        ...props, frame: { ...props.frame, restTransforms: { hips: transform } },
      });
      assert.ok(result.success, problem);
      assert.deepEqual((result.warnings ?? []).map((error: IAutoMovieExportError): string => error.path + ":" + error.value),
        ["frame.restTransforms:hips"]);
      assert.deepEqual(result.value.model.skeleton!.bones[0]!.rest, rest(0));
      // The rest of the edit still applies.
      assert.equal(mesh(result.value.model).positions[3], 2);
    });

  test("uses the evaluated neutral sentinel only for explicit undriven slots", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const weights: (number | undefined)[] = AutoMovieGeometrySkinning.prepareMorphTargetWeights(
      mesh(props.model).targets!,
    )({ skeleton: "body", root: null, joints: [] });
    assert.deepEqual(weights, [undefined, 0, undefined]);
    assert.deepEqual(capture({ ...props, weights }).weights, Float64Array.of(0, 0, 0));
    const missing: (number | undefined)[] = new Array<number | undefined>(3);
    missing[1] = undefined;
    missing[2] = undefined;
    const { shape, paths } = settle({ ...props, weights: missing });
    assert.deepEqual(paths, ["weights[0]", "weights[1]"]);
    assert.deepEqual(shape.weights, new Float64Array(3));
  });

  test("keeps a neutral frame and its target defaults independent from a subsequent edit", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const base: IAutoMovieMesh = mesh(props.model);
    const targets: AutoMovieExport.IShapeDelta[] = base.targets!.map(
      (target: IAutoMovieMeshMorphTarget): AutoMovieExport.IShapeDelta => ({
        name: target.name,
        indices: target.indices ? new Uint32Array(target.indices) : null,
        positions: new Float32Array(target.positions),
        normals: target.normals ? new Float32Array(target.normals) : null,
      }),
    );
    const neutral: AutoMovieExport.ICapturedShape = capture({
      ...props, weights: [0, 0, 0],
      frame: { positions: new Float64Array(base.positions), normals: props.frame.normals, morphDeltas: targets },
    });
    const changed: AutoMovieExport.ICapturedShape = capture({ ...props, revision: "edited" });
    assert.equal(neutral.model.skeleton, props.model.skeleton);
    assert.deepEqual(neutral.restFrames, {});
    assert.deepEqual(mesh(neutral.model).positions, base.positions);
    assert.equal(mesh(neutral.model).targets![0]!.positions[0], 0.25);
    assert.equal(mesh(changed.model).targets![0]!.positions[0], 0.5);
    assert.deepEqual(neutral.weights, new Float64Array(3));
    assert.equal(neutral.weights === changed.weights, false);
  });

  test("projects a small region without allocating storage proportional to a large master", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const positions: Float64Array = new Float64Array(3 * 512);
    const normals: Float64Array = new Float64Array(positions.length);
    for (let i: number = 2; i < normals.length; i += 3) normals[i] = 1;
    positions[3 * 500] = 4;
    positions[3 * 3 + 1] = 1;
    const deltas: readonly AutoMovieExport.IShapeDelta[] = props.frame.morphDeltas!;
    const result: AutoMovieExport.ICapturedShape = capture({
      ...props, parts: [{ id: "part-1", vertices: Uint32Array.of(3, 0, 500, 0) }],
      frame: { ...props.frame, positions, normals, morphDeltas: [
        { ...deltas[0]!, positions: new Float32Array(positions.length) }, deltas[1]!, deltas[2]!,
      ] },
      captureBytes: 512,
    });
    const local: IAutoMovieMesh = mesh(result.model);
    assert.equal(result.captureBytes, 512);
    assert.equal(local.positions[6], 4);
    assert.deepEqual(local.targets![1]!.indices, Uint32Array.of(1, 3));
    assert.deepEqual(local.targets![2]!.indices, Uint32Array.of(0));
  });

  test("reports mismatched source identities and unsupported rows in declaration order", (): void => {
    const props: AutoMovieExport.IShape = edit();
    const deltas: readonly AutoMovieExport.IShapeDelta[] = props.frame.morphDeltas!;
    const { shape, paths } = settle({
      ...props, frame: { ...props.frame, morphDeltas: [
        { ...deltas[0]!, name: "bend" },
        { ...deltas[1]!, indices: Uint32Array.of(4) },
        { ...deltas[2]!, indices: Uint32Array.of(2, 2), positions: new Float32Array(6) },
      ] },
    });
    assert.deepEqual(paths, ["frame.morphDeltas[1].indices", "frame.morphDeltas[2].indices", "parts[0]"]);
    // The part carries the targets of the edit. Each takes the driver of its name,
    // and one without usable support changes nothing.
    const targets: readonly IAutoMovieMeshMorphTarget[] = mesh(shape.model).targets!;
    assert.deepEqual(targets.map(({ name, driver, positions }: IAutoMovieMeshMorphTarget): unknown[] =>
      [name, driver !== undefined, positions.length]), [["bend", true, 12], ["bend", true, 0], ["corner", false, 0]]);
  });

  test("tells live contact and relief until each has its explicit omission", async (): Promise<void> => {
    const props: AutoMovieExport.IShape = edit();
    const source: IAutoMovieMesh = mesh(props.model);
    source.reliefWeights = [0, 0.5, 1, 1];
    source.contact = {
      regions: [{ centres: [0, 0, 0], alphas: [1], betas: [1, 0, 0], radius: 1, bounds: [-1, -1, -1, 1, 1, 1] }],
      carriers: ["spine"], pairs: [], clearance: 0, vertexRegions: [0, 0, 0, 0],
    };
    const shape: AutoMovieExport.ICapturedShape = capture(props);
    const ungranted: Awaited<ReturnType<typeof prepare>> = await prepare(shape, "glb");
    assert.ok(ungranted.success, JSON.stringify(ungranted));
    ungranted.value.dispose();
    assert.deepEqual((ungranted.warnings ?? []).map((e: IAutoMovieExportError): string | number | null => e.value), ["contact", "material"]);
    const path: string[] = ["model", props.model.id, "part", "part-1"];
    const partial: Awaited<ReturnType<typeof prepare>> = await prepare(shape, "glb", [
      { feature: "contact", loss: "unsupported", source: path },
      { feature: "material", loss: "unsupported", source: path },
    ]);
    assert.ok(partial.success, JSON.stringify(partial));
    partial.value.dispose();
    assert.deepEqual((partial.warnings ?? []).map((error: IAutoMovieExportError): string => error.path),
      [JSON.stringify([...path, "reliefWeights"])]);
    const approved: Awaited<ReturnType<typeof prepare>> = await prepare(shape, "glb", [
      { feature: "contact", loss: "unsupported", source: path },
      { feature: "material", loss: "unsupported", source: [...path, "reliefWeights"] },
    ]);
    assert.ok(approved.success, JSON.stringify(approved));
    assert.equal(approved.warnings, undefined);
    approved.value.dispose();
  });
});
