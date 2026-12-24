import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import assert from "node:assert/strict";

import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportModel,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieHelperBone,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  type Document,
  type AnimationChannel,
  type Node,
  type Primitive,
  type Root,
  type Skin,
  type TypedArray,
  type mat4,
  type vec3,
  WebIO,
} from "@gltf-transform/core";
import { describe, onTestFinished, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { checkGltfFiles } from "../../../internal/test/export/checkGltfFiles";
import { createExportModel } from "../../../internal/test/export/createExportModel";
import type { IGltfAsset } from "./IGltfAsset";
import { createGltfNames } from "./createGltfNames";
import { prepareGltfRig } from "./prepareGltfRig";

function transform(x: number, scale: number = 1): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: scale, y: 1, z: 1 },
  };
}

function triangle(model: IAutoMovieModel): IAutoMovieMesh {
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    normals: null, uvs: null, indices: [0, 1, 2], skin: null,
  };
  model.parts[0]!.geometry = { type: "mesh", mesh };
  model.parts[0]!.transform = transform(3);
  return mesh;
}

async function prepare(
  model: IAutoMovieModel,
  format: "glb" | "gltf",
  influences: number = 8,
  standalone: boolean = false,
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const request: IAutoMovieExportRequest = {
    type: "selection", scene: "s", revision: "r", evaluation: { type: "rest" },
    placements: [{ id: "actor", parts: [model.parts[0]!.id] }],
    target: { format, extensions: [], influences, recipient: "glTF Transform 4.5" },
    required: ["skin", "influences"], budgets: [], allow: [],
    limits: { outputBytes: 100000, captureBytes: 4096, samples: 10 },
  };
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: standalone ? { ...request, type: "model", model: model.id } : request,
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "r", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [model], clips: [], production: null, resources: [], outcomes: [],
      scenes: [{ id: "s", name: null, cameras: [], lights: [], nodes: [
        { id: "actor", model: model.id, pose: null, motion: null, transform: transform(10) },
      ] }],
      release(): void {},
    }) },
  });
  assert.ok(result.success);
  return result.value.prepare();
}

async function read(model: IAutoMovieModel, format: "glb" | "gltf"): Promise<Document> {
  const prepared: Awaited<ReturnType<typeof prepare>> = await prepare(model, format);
  assert.ok(prepared.success, JSON.stringify(prepared));
  const delivery: ReturnType<typeof prepared.value.write> = prepared.value.write();
  assert.ok(delivery.success);
  const files: readonly IAutoMovieExportFile[] = delivery.value.files;
  await checkGltfFiles(files);
  const io: WebIO = new WebIO();
  return format === "glb" ? io.readBinary(files[0]!.bytes) : io.readJSON({
    json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
    resources: { "scene.bin": files[1]!.bytes },
  });
}

describe("joint hierarchy and inverse binds", (): void => {
  test.each(["rest", "motion"] as const)("cannot certify a reduction from bind cancellation or endpoint-only samples in %s", async (kind: "rest" | "motion"): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    const names: AutoMovieHumanoidBone[] = ["hips", "spine", "chest", "neck", "head", "leftEye", "rightEye", "jaw"];
    model.skeleton = { id: "rig", bones: names.map((bone: AutoMovieHumanoidBone): IAutoMovieBone => ({
      bone, parent: bone === "hips" ? null : "hips", rest: transform(0), constraint: null,
    })) };
    mesh.skin = {
      joints: names, influences: 8,
      boneIndices: [0, 1, 2].flatMap((): number[] => [0, 1, 2, 3, 4, 5, 6, 7]),
      weights: [0, 1, 2].flatMap((): number[] => [3 / 16, 3 / 32, 3 / 32, 1 / 16, 3 / 8, 1 / 16, 1 / 16, 1 / 16]),
    };
    const instants: number[] = [];
    const clip: IAutoMovieExportSource.IClip = {
      id: "turn", duration: 1, channels: ["head", "leftEye", "rightEye"].map((joint: string): IAutoMovieExportSource.IChannel => ({
        source: ["model", model.id, "joint", joint], path: "rotation", interpolation: "LINEAR", times: [0, 1],
      })),
      sample(t: number): number[][] {
        instants.push(t);
        const half: number = 85 * Math.PI / 180 * t;
        return [1, -1, -1].map((sign: number): number[] => [0, 0, sign * Math.sin(half), Math.cos(half)]);
      },
    };
    const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request: {
        type: "model", model: model.id, revision: "r",
        evaluation: kind === "rest" ? { type: "rest" } : { type: "clips", clips: [{ id: clip.id, start: 0, end: 1 }] },
        target: { format: "glb", extensions: [], influences: 4, recipient: "four slots" },
        limits: { outputBytes: 65536, captureBytes: 4096, samples: 5 }, required: ["skin"],
        allow: [{ source: null, feature: "influences", loss: "approximated" }, { source: null, feature: "animation", loss: "approximated" }],
        budgets: [{ feature: "influences", metric: "position-m", maximum: 0.5, coverage: "sampled" }],
      },
      source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [model], clips: [clip], scenes: [], production: null, resources: [], outcomes: [], release(): void {},
      }) },
    });
    assert.ok(admitted.success);
    const result: Awaited<ReturnType<typeof admitted.value.prepare>> = await admitted.value.prepare();
    assert.ok(result.success, JSON.stringify(result));
    result.value.dispose();
    assert.ok(result.warnings?.some((error: IAutoMovieExportError): boolean => error.kind === "loss"));
    const spatial: IAutoMovieExportOutcome["evidence"][number] | undefined = result.value.report.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "influences",
    )!.evidence.find((item: IAutoMovieExportOutcome["evidence"][number]): boolean => item.metric === "position-m");
    if (kind === "rest") {
      assert.ok(spatial?.type === "unknown");
      assert.deepEqual(instants, []);
    } else {
      assert.ok(spatial?.type === "measured" && spatial.bound === null);
      // The longest radius is 4 m. Two opposite 1/8 changes cancel
      // axial displacement and add transverse terms, giving sin(85°).
      assert.ok(Math.abs(spatial.maximum - Math.sin(85 * Math.PI / 180)) <= 16 * Number.EPSILON);
      assert.ok(instants.includes(0.5));
      assert.equal(instants.length, 5);
    }
  });
  test("measures discarded mass separately from world-space weight reduction at the composed pose", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    const names: AutoMovieHumanoidBone[] = ["hips", "spine", "chest", "neck", "head", "leftEye", "rightEye", "jaw"];
    model.skeleton = { id: "rig", bones: names.map((bone: AutoMovieHumanoidBone): IAutoMovieBone => ({
      bone, parent: bone === "hips" ? null : "hips", rest: transform(0), constraint: null,
    })) };
    mesh.skin = {
      joints: names, influences: 8,
      boneIndices: [0, 1, 2].flatMap((): number[] => [0, 1, 2, 3, 4, 5, 6, 7]),
      weights: [0, 1, 2].flatMap((): number[] => [3 / 16, 3 / 32, 3 / 32, 1 / 16, 3 / 8, 1 / 16, 1 / 16, 1 / 16]),
    };
    const clip: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1, channels: [{
        source: ["model", model.id, "joint", "head"], path: "translation", interpolation: "LINEAR", times: [0, 1],
      }],
      sample: (t: number): number[][] => [[t, 0, 0]],
    };
    for (const [maximum, coverage, clean, samples, nonlinear, step] of [
      [0.125, "sampled", true, 5, false], [0.124, "sampled", false, 5, false], [0.125, "continuous", false, 5, false],
      [0.125, "sampled", false, 4, false],
      [0.125, "sampled", false, 5, true],
      [0.124, "sampled", false, 5, false, true],
    ] as const) {
      // A dropped eye's 1/16 contribution jumps by two metres at t=1,
      // cancelling the head's 1/8 residual only at the actual endpoint.
      const motion: IAutoMovieExportSource.IClip = step ? {
        ...clip, channels: [...clip.channels!, {
          source: ["model", model.id, "joint", "leftEye"], path: "translation", interpolation: "STEP", times: [0, 1],
        }],
        sample(t: number, side: "at" | "before" | "after"): number[][] {
          return [[t, 0, 0], [t === 1 && side === "at" ? 2 : 0, 0, 0]];
        },
      } : nonlinear ? { ...clip, sample: (t: number): number[][] => [[t * t, 0, 0]] } : clip;
      const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
        request: {
          type: "model", model: model.id, revision: "r",
          evaluation: { type: "clips", clips: [{ id: clip.id, start: 0, end: 1 }] },
          target: { format: "glb", extensions: [], influences: 4, recipient: "four slots" },
          limits: { outputBytes: 65536, captureBytes: 4096, samples }, required: ["skin"],
          allow: [{ source: null, feature: "influences", loss: "approximated" }],
          budgets: [{ feature: "influences", metric: "position-m", maximum, coverage }],
        },
        source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
          revision: "r", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
          models: [model], clips: [motion],
          scenes: [], production: null, resources: [], outcomes: [],
          release(): void {},
        }) },
      });
      assert.ok(admitted.success);
      const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admitted.value.prepare();
      const report: IAutoMovieExportReport = plan.success ? plan.value.report : plan.value;
      if (plan.success) plan.value.dispose();
      assert.equal(plan.success, samples !== 4);
      assert.equal(plan.success && !plan.warnings?.length, clean);
      if (nonlinear) {
        assert.ok(plan.warnings?.some((error: IAutoMovieExportError): boolean => error.kind === "binding" && error.value === 0.5));
        const movement: IAutoMovieExportOutcome["evidence"][number] = report.outcomes.find(
          (item: IAutoMovieExportOutcome): boolean => item.feature === "animation")!.evidence[0]!;
        assert.ok(movement.type === "measured" && movement.maximum === 0.25);
      }
      if (samples === 4) {
        assert.ok(!plan.success && plan.errors[0]!.kind === "capacity" && plan.errors[0]!.value === 5);
        continue;
      }
      const evidence: IAutoMovieExportOutcome["evidence"] = report.outcomes.find(
        (item: IAutoMovieExportOutcome): boolean => item.feature === "influences",
      )!.evidence;
      // Exactly one quarter of the mass is lost. At t=1 the moving head
      // contributes 3/8 m before and 1/2 m after reduction, all dyadic.
      const spatial: IAutoMovieExportOutcome["evidence"][number] | undefined = evidence.find(
        (item: IAutoMovieExportOutcome["evidence"][number]): boolean => item.metric === "position-m",
      );
      assert.ok(spatial?.type === "measured");
      assert.equal(spatial.maximum, 0.125);
      if (step) assert.deepEqual(spatial.witness.slice(0, 5), ["clip", "move", "second", "1", "before"]);
      assert.equal(spatial.bound, null);
    }
  });
  test("stretch on a weighted helper leaves the next helper's rigid frame alone", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    const constraint: IAutoMovieHelperBone["constraint"] = { flexion: null, abduction: null, twist: null };
    model.skeleton = {
      id: "rig", bones: [{ bone: "hips", parent: null, rest: transform(1), constraint: null }],
      helpers: [
        { bone: "tongueRoot", parent: "hips", rest: transform(2), constraint },
        { bone: "tongueTip", parent: "tongueRoot", rest: transform(1), constraint },
      ],
    };
    mesh.skin = {
      joints: ["tongueRoot", "tongueTip"],
      boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    };
    const doc: Document = await read(model, "glb");
    const [base, child]: Node[] = doc.getRoot().listSkins()[0]!.listJoints();
    assert.equal(base!.getWorldTranslation()[0], 13);
    assert.equal(child!.getWorldTranslation()[0], 14);
    base!.setScale([2, 1, 1]);
    assert.equal(child!.getWorldTranslation()[0], 14);
    assert.equal(child!.getWorldScale()[0], 1);
    for (const scope of ["joint", "stretch"] as const) {
      const clip: IAutoMovieExportSource.IClip = {
        id: "elongate", duration: 1,
        channels: [{ source: ["model", model.id, scope, "tongueRoot"], path: "scale", interpolation: "LINEAR", times: [0, 1] }],
        sample: (time: number): number[][] => [[1 + time, 1, 1]],
      };
      const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
        request: {
          type: "model", model: model.id, revision: "rig",
          target: { format: "glb", recipient: "glTF Transform", extensions: [], influences: 4 },
          evaluation: { type: "clips", clips: [{ id: clip.id, start: 0, end: 1 }] },
          limits: { outputBytes: 65536, captureBytes: 100, samples: 4 },
          required: ["animation", "skin"], allow: [], budgets: [],
        },
        source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
          revision: "rig", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
          models: [model], clips: [clip], scenes: [], production: null, resources: [], outcomes: [],
          release(): void {},
        }) },
      });
      assert.ok(admission.success);
      const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await admission.value.prepare();
      if (scope === "joint") {
        assert.ok(plan.success, JSON.stringify(plan));
        plan.value.dispose();
        // A rigid joint has no scale to write, so the channel is left out.
        assert.ok(plan.warnings?.some((error: IAutoMovieExportError): boolean => error.kind === "binding" && error.value === "scale"));
        assert.ok(plan.warnings?.some((error: IAutoMovieExportError): boolean => error.path === "required" && error.value === "animation"));
        continue;
      }
      assert.ok(plan.success);
      const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
      assert.ok(delivery.success);
      await checkGltfFiles(delivery.value.files);
      const animated: Root = (await new WebIO().readBinary(delivery.value.files[0]!.bytes)).getRoot();
      const [parent, tip]: Node[] = animated.listSkins()[0]!.listJoints();
      const channel: AnimationChannel = animated.listAnimations()[0]!.listChannels()[0]!;
      assert.equal(channel.getTargetNode(), parent);
      assert.equal(channel.getTargetPath(), "scale");
      const scale: vec3 = [0, 0, 0];
      channel.getSampler()!.getOutput()!.getElement(1, scale);
      parent!.setScale(scale);
      assert.equal(parent!.getWorldScale()[0], 2);
      assert.equal(tip!.getWorldTranslation()[0], 4);
      assert.equal(tip!.getWorldScale()[0], 1);
    }
    base!.getParentNode()!.setTranslation([4, 0, 0]);
    assert.equal(base!.getWorldTranslation()[0], 15);
    assert.equal(child!.getWorldTranslation()[0], 16);
  });

  test("exports two linked wagons as two roots of one skin", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    // The interface names joints by human words only, so the wagons are "hips" and "chest".
    model.skeleton = { id: "train", bones: [
      { bone: "hips", parent: null, rest: transform(1), constraint: null },
      { bone: "chest", parent: null, rest: transform(5), constraint: null },
    ] };
    mesh.skin = {
      joints: ["hips", "chest"],
      boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    };
    const doc: Document = await read(model, "glb");
    const [front, rear]: Node[] = doc.getRoot().listSkins()[0]!.listJoints();
    assert.equal(front!.getParentNode(), rear!.getParentNode());
    assert.equal(rear!.getWorldTranslation()[0] - front!.getWorldTranslation()[0], 4);
  });

  test("reports each driving field of a joint once, with its name", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    triangle(model);
    model.skeleton = {
      id: "rig", bones: [{ bone: "hips", parent: null, rest: transform(1), constraint: null }],
      helpers: [
        { bone: "tongueRoot", parent: "hips", rest: transform(2), slide: null, closure: null,
          constraint: { flexion: null, abduction: null, twist: null }, follow: { source: "hips", terms: [] } },
      ],
      floors: [],
    };
    const outcomes: IAutoMovieExportOutcome[] = [];
    const errors: IAutoMovieExportError[] = [];
    prepareGltfRig(
      { nodes: [{ name: "m" }], movable: new Map(), name: createGltfNames("source") } as unknown as IGltfAsset,
      model.skeleton, 0, ["model", "m"], "m.glb", outcomes, errors, "",
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(
      outcomes.filter(({ feature }: IAutoMovieExportOutcome): boolean => feature === "driver")
        .map(({ source }: IAutoMovieExportOutcome): readonly string[] => source),
      [["model", "m", "joint", "tongueRoot", "follow"]],
    );
  });

  test("keeps the first of two joints and opens a cycle before attachment FK", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    triangle(model);
    model.skeleton = { id: "rig", bones: [
      { bone: "hips", parent: null, rest: transform(0), constraint: null },
      { bone: "spine", parent: "hips", rest: transform(1), constraint: null },
      { bone: "spine", parent: "hips", rest: transform(2), constraint: null },
    ] };
    model.parts[0]!.attachedBone = "spine";
    const duplicate: Awaited<ReturnType<typeof prepare>> = await prepare(model, "glb", 8, true);
    assert.deepEqual(changed(duplicate), [JSON.stringify(["model", model.id, "joint", "spine"])]);
    model.skeleton.bones[2]!.bone = "chest";
    model.skeleton.bones[2]!.parent = "spine";
    model.skeleton.bones[1]!.parent = "chest";
    const cycle: Awaited<ReturnType<typeof prepare>> = await prepare(model, "glb", 8, true);
    assert.deepEqual(changed(cycle), [JSON.stringify(["model", model.id, "joint", "chest"])]);

    function changed(plan: Awaited<ReturnType<typeof prepare>>): string[] {
      assert.ok(plan.success, JSON.stringify(plan));
      plan.value.dispose();
      return (plan.warnings ?? []).filter((error: IAutoMovieExportError): boolean => error.kind === "binding")
        .map((error: IAutoMovieExportError): string => error.path);
    }
  });

  test("matches a CPU bend dominated by slot five and reports unlicensed reduction", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    const names: AutoMovieHumanoidBone[] = ["hips", "spine", "chest", "neck", "head", "leftEye", "rightEye", "jaw"];
    model.skeleton = { id: "rig", bones: names.map((bone: AutoMovieHumanoidBone): IAutoMovieBone => ({
      bone, parent: bone === "hips" ? null : "hips", rest: transform(bone === "hips" ? 1 : 2), constraint: null,
    })) };
    mesh.skin = {
      joints: names, influences: 8,
      boneIndices: [0, 1, 2].flatMap((): number[] => [0, 1, 2, 3, 4, 5, 6, 7]),
      weights: [0, 1, 2].flatMap((): number[] => [1, 1, 1, 1, 9, 1, 1, 1].map((v: number): number => v / 16)),
    };
    const doc: Document = await read(model, "glb");
    const root: Root = doc.getRoot();
    const skin: Skin = root.listSkins()[0]!;
    const primitive: Primitive = root.listMeshes()[0]!.listPrimitives()[0]!;
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    onTestFinished((): void => compiler.close());
    const rig = compiler.motion.query.prepareRig({ skeleton: model.skeleton });
    assert.ok(rig.success);
    const sample = rig.value.read({ pose: { skeleton: model.skeleton.id, root: null, joints: [] } });
    assert.ok(sample.success);
    const rest: readonly IAutoMovieResolvedBone[] = sample.value.bones;
    const posed: IAutoMovieResolvedBone[] = structuredClone([...rest]);
    const head: IAutoMovieResolvedBone = posed.find((bone: IAutoMovieResolvedBone): boolean => bone.bone === "head")!;
    head.worldRotation = { x: 0, y: 0, z: 1, w: 0 };
    head.localRotation = head.worldRotation;
    const cpu: number[] = AutoMovieGeometrySkinning.prepareSkinMesh({
      ...mesh, positions: mesh.positions.map((v: number, i: number): number => i % 3 === 0 ? v + 3 : v),
    }, rest)(posed);
    const joints: Node[] = skin.listJoints();
    joints[4]!.setRotation([0, 0, 1, 0]);
    const binds: TypedArray = skin.getInverseBindMatrices()!.getArray()!;
    const positions: TypedArray = primitive.getAttribute("POSITION")!.getArray()!;
    for (let vertex: number = 0; vertex < 3; ++vertex) {
      const point: number[] = [0, 0, 0];
      for (const bank of [0, 1]) {
        const indices: TypedArray = primitive.getAttribute("JOINTS_" + bank)!.getArray()!;
        const weights: TypedArray = primitive.getAttribute("WEIGHTS_" + bank)!.getArray()!;
        for (let slot: number = 4 * vertex; slot < 4 * vertex + 4; ++slot) {
          const joint: number = indices[slot]!;
          const world: mat4 = joints[joint]!.getWorldMatrix();
          const x: number = positions[3 * vertex]! + binds[16 * joint + 12]!;
          const y: number = positions[3 * vertex + 1]!;
          for (let axis: number = 0; axis < 3; ++axis)
            point[axis] = point[axis]! + weights[slot]! *
              (world[axis]! * x + world[axis + 4]! * y + world[axis + 12]!);
        }
      }
      // All fixture quantities are dyadic, including this 180-degree bend.
      // Every product and sum fits exactly within the binary64 significand.
      for (let axis: number = 0; axis < 3; ++axis) {
        const expected: number = cpu[3 * vertex + axis]! + (axis === 0 ? 10 : 0);
        assert.equal(Math.abs(point[axis]! - expected), 0);
      }
    }
    const reduced: Awaited<ReturnType<typeof prepare>> = await prepare(model, "glb", 4);
    assert.ok(reduced.success, JSON.stringify(reduced));
    reduced.value.dispose();
    assert.ok(reduced.warnings?.some((error: IAutoMovieExportError): boolean => error.kind === "loss" && error.value === "influences"));
    const outcome: IAutoMovieExportOutcome = reduced.value.report.outcomes.find((item: IAutoMovieExportOutcome): boolean => item.feature === "influences")!;
    assert.equal(outcome.status, "approximated");
    const mass: IAutoMovieExportOutcome["evidence"][number] | undefined = outcome.evidence.find((item: IAutoMovieExportOutcome["evidence"][number]): boolean => item.metric === "discarded-weight");
    assert.ok(mass?.type === "measured" && mass.maximum === 0.25);
  });

  test.each(["glb", "gltf"] as const)("reports a corrective network that is omitted without a grant in %s", async (format: "glb" | "gltf"): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    model.skeleton = { id: "rig", bones: [
      { bone: "hips", parent: null, rest: transform(0), constraint: null },
      { bone: "spine", parent: "hips", rest: transform(1), constraint: null },
    ] };
    const still: IAutoMovieResolvedBone["worldRotation"] = { x: 0, y: 0, z: 0, w: 1 };
    mesh.skin = {
      joints: ["hips", "spine"],
      boneIndices: [0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      correctives: {
        network: {
          vertices: 1,
          hidden: { starts: Uint32Array.of(0, 1), columns: Uint32Array.of(1), values: Float32Array.of(1) },
          output: { starts: Uint32Array.of(0, 1), columns: Uint32Array.of(0), values: Float32Array.of(1) },
          blend: { starts: Uint32Array.of(0, 1), columns: Uint32Array.of(0), values: Float32Array.of(1) },
        },
        joints: [{ bone: "spine", parent: "hips", before: still, after: still }],
        swings: [], turns: [0, 0, 0, 1], carriers: ["spine"], moved: [1],
        places: { starts: Uint32Array.of(0, 1), columns: Uint32Array.of(0), values: Float32Array.of(1) },
      },
    };
    let releases: number = 0;
    const admit = (changes: Partial<IAutoMovieExportModel>): ReturnType<typeof AutoMovieExport.admit> => AutoMovieExport.admit({
      request: {
        type: "model", model: model.id, revision: "r", evaluation: { type: "rest" },
        target: { format, extensions: [], influences: 4, recipient: "glTF Transform 4.5" },
        required: ["skin", "influences"], budgets: [], allow: [],
        limits: { outputBytes: 100000, captureBytes: 4096, samples: 10 },
        ...changes,
      },
      source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "r", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [model], clips: [], production: null, resources: [], outcomes: [], scenes: [],
        release(): void { ++releases; },
      }) },
    });
    const lose = async (changes: Partial<IAutoMovieExportModel>): Promise<readonly IAutoMovieExportError[]> => {
      releases = 0;
      const admitted: ReturnType<typeof admit> = admit(changes);
      assert.ok(admitted.success);
      const prepared: Awaited<ReturnType<typeof prepare>> = await admitted.value.prepare();
      assert.ok(prepared.success, JSON.stringify(prepared));
      assert.equal(releases, 0);
      prepared.value.dispose();
      assert.equal(releases, 1);
      const lost: IAutoMovieExportOutcome | undefined = prepared.value.report.outcomes.find(
        (item: IAutoMovieExportOutcome): boolean => item.feature === "correctives",
      );
      assert.ok(lost !== undefined && lost.status === "unsupported" && lost.destination === null);
      return prepared.warnings ?? [];
    };
    const source: string[] = ["model", model.id, "part", model.parts[0]!.id];
    const omit: IAutoMovieExportModel["allow"][number] = { feature: "correctives", loss: "unsupported", source };
    const ungranted: readonly IAutoMovieExportError[] = await lose({});
    assert.deepEqual(ungranted.map(({ kind, value }: IAutoMovieExportError): unknown[] => [kind, value]), [["loss", "correctives"]]);
    // Neither another loss of the feature nor another source grants this one.
    for (const grant of [{ ...omit, loss: "approximated" as const }, { ...omit, source: ["model", "other"] }])
      assert.equal((await lose({ allow: [grant] }))[0]!.kind, "loss");
    // A grant waives neither a requirement, a numeric budget nor a limit.
    const required: ReturnType<typeof admit> = admit({ allow: [omit], required: ["skin", "correctives"] });
    assert.ok(required.success && required.warnings?.some(({ kind }: IAutoMovieExportError): boolean => kind === "policy"));
    required.value.dispose();
    assert.ok((await lose({ required: ["skin", "correctives"] })).some(({ path }: IAutoMovieExportError): boolean => path === "required"));
    assert.equal((await lose({
      allow: [omit], budgets: [{ feature: "correctives", metric: "position-m", maximum: 1, coverage: "sampled" }],
    }))[0]!.kind, "loss");
    releases = 0;
    const small: ReturnType<typeof admit> = admit({ allow: [omit], limits: { outputBytes: 64, captureBytes: 4096, samples: 10 } });
    assert.ok(small.success);
    const full: Awaited<ReturnType<typeof prepare>> = await small.value.prepare();
    assert.ok(!full.success && full.errors[0]!.kind === "capacity");
    assert.equal(releases, 1);

    releases = 0;
    const granted: ReturnType<typeof admit> = admit({ allow: [omit] });
    assert.ok(granted.success);
    const plan: Awaited<ReturnType<typeof prepare>> = await granted.value.prepare();
    assert.ok(plan.success);
    assert.ok(plan.value.report.outcomes.some((item: IAutoMovieExportOutcome): boolean => item.feature === "correctives"));
    assert.equal(releases, 0);
    const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(delivery.success);
    assert.equal(releases, 1);
    await checkGltfFiles(delivery.value.files);
    // What is left is the plain skin, byte for byte.
    delete mesh.skin.correctives;
    const bare: ReturnType<typeof admit> = admit({});
    assert.ok(bare.success);
    const plain: Awaited<ReturnType<typeof prepare>> = await bare.value.prepare();
    assert.ok(plain.success);
    assert.ok(plain.value.report.outcomes.every((item: IAutoMovieExportOutcome): boolean => item.feature !== "correctives"));
    const reference: ReturnType<typeof plain.value.write> = plain.value.write();
    assert.ok(reference.success);
    assert.deepEqual(delivery.value.files, reference.value.files);
  });

  test.each(["glb", "gltf"] as const)("retains a moved joint's stored bind without its mesh in %s",async (format: "glb" | "gltf"): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    model.parts.push({ ...model.parts[0]!, id: "link", transform: transform(7, 2),
      geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } } });
    mesh.partSkin = {
      joints: ["link"], binds: [transform(1, 2)], boneIndices: Array(12).fill(0),
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    };
    const doc: Document = await read(model, format);
    const root: Root = doc.getRoot();
    assert.equal(root.listMeshes().length, 1);
    const skin: Skin = root.listSkins()[0]!;
    const link: Node = skin.listJoints()[0]!;
    assert.equal(link.getMesh(), null);
    assert.equal(link.getWorldTranslation()[0], 17);
    assert.equal(link.getWorldTranslation()[1], 0);
    assert.equal(link.getWorldTranslation()[2], 0);
    const bind: TypedArray = skin.getInverseBindMatrices()!.getArray()!;
    assert.equal(bind[0], 0.5);
    assert.equal(bind[12], 1);
    // Mesh origin at 3, moved by 6, then placed at 10.
    assert.equal(link.getWorldTranslation()[0]! + link.getWorldScale()[0]! * bind[12]!, 19);
    const skinned: Node = root.listNodes().find((node: Node): boolean => node.getSkin() !== null)!;
    assert.equal(skinned.getParentNode(), null);
    assert.equal(Math.hypot(...skinned.getWorldTranslation()), 0);
  });

  test("ignores skeletal rest scale, keeps palette order and reports unlicensed DQ", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    const mesh: IAutoMovieMesh = triangle(model);
    model.skeleton = { id: "rig", bones: [
      { bone: "spine", parent: "hips", rest: transform(2, 5), constraint: null },
      { bone: "hips", parent: null, rest: transform(1, 4), constraint: null },
    ] };
    mesh.skin = {
      joints: ["spine", "hips"], boneIndices: [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
      weights: [0.25, 0.75, 0, 0, 0.25, 0.75, 0, 0, 0.25, 0.75, 0, 0],
    };
    const doc: Document = await read(model, "glb");
    const skin: Skin = doc.getRoot().listSkins()[0]!;
    for (const [index, joint] of skin.listJoints().entries()) {
      const [x, y, z]: vec3 = joint.getWorldTranslation();
      assert.equal(Math.hypot(x - (index === 0 ? 13 : 11), y, z), 0);
    }
    const bind: TypedArray = skin.getInverseBindMatrices()!.getArray()!;
    assert.deepEqual([bind[0], bind[12], bind[16], bind[28]], [1, 0, 1, 2]);
    mesh.skin.method = "dual-quaternion";
    const blended: Awaited<ReturnType<typeof prepare>> = await prepare(model, "glb");
    assert.ok(blended.success, JSON.stringify(blended));
    blended.value.dispose();
    assert.ok(blended.warnings?.some((error: IAutoMovieExportError): boolean => error.kind === "loss"));
  });
});
