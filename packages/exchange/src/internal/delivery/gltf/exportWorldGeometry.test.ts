import { nclose } from "@automovie/config";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieExportDelivery,
  IAutoMovieExportFile,
  IAutoMovieExportModel,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  type Accessor,
  type Animation,
  type AnimationSampler,
  type Document,
  type Node,
  type Primitive,
  type Root,
  type Skin,
  type vec3,
  WebIO,
} from "@gltf-transform/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";
import { createExportModel } from "../../test/export/createExportModel";

interface IImported {
  root: Root;
  node(id: string, feature?: "geometry" | "hierarchy"): Node;
}

/** Only emitted resources are available to either reader. */
async function reimport(
  model: IAutoMovieModel,
  format: "glb" | "gltf",
  clip?: IAutoMovieExportSource.IClip,
): Promise<IImported> {
  const request: IAutoMovieExportModel = {
    type: "model",
    model: model.id,
    revision: "a",
    evaluation: clip
      ? { type: "clips", clips: [{ id: clip.id, start: 0, end: clip.duration }] }
      : { type: "rest" },
    target: { format, recipient: "glTF Transform", influences: 8, extensions: [] },
    required: ["geometry"],
    allow: [],
    budgets: [],
    limits: { outputBytes: 65536, captureBytes: 4096, samples: 32 },
  };
  let releases: number = 0;
  const admission: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request,
    source: {
      acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: "a", basis: "right-handed-y-up", metersPerUnit: 1,
        captureBytes: 0, models: [model], clips: clip ? [clip] : [],
        scenes: [], production: null, resources: [], outcomes: [],
        release(): void {
          ++releases;
        },
      }),
    },
  });
  if (!admission.success) assert.fail(JSON.stringify(admission.errors));
  const plan: Awaited<ReturnType<typeof admission.value.prepare>> =
    await admission.value.prepare();
  if (!plan.success) assert.fail(JSON.stringify(plan.errors));
  const output: ReturnType<typeof plan.value.write> = plan.value.write();
  if (!output.success) assert.fail(JSON.stringify(output.errors));
  assert.equal(releases, 1);
  const { files, report }: IAutoMovieExportDelivery = output.value;
  await checkGltfFiles(files);
  const io: WebIO = new WebIO();
  const main: IAutoMovieExportFile = files[0]!;
  const doc: Document = format === "glb"
    ? await io.readBinary(main.bytes)
    : await io.readJSON({
        json: JSON.parse(new TextDecoder().decode(main.bytes)),
        resources: Object.fromEntries(
          files.slice(1).map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] =>
            [file.name, file.bytes],
          ),
        ),
      });
  const root: Root = doc.getRoot();
  const nodes: Node[] = root.listNodes();
  return {
    root,
    node(id: string, feature: "geometry" | "hierarchy" = "geometry"): Node {
      const match: IAutoMovieExportOutcome | undefined = report.outcomes.find(
        (row: IAutoMovieExportOutcome): boolean =>
          row.feature === feature && row.source.at(-1) === id,
      );
      assert.ok(match?.destination, id);
      assert.equal(match.destination.file, main.name);
      assert.match(match.destination.pointer, /^\/nodes\/\d+$/u);
      return nodes[Number(match.destination.pointer.slice(7))]!;
    },
  };
}

function at(x: number, y: number = 0, z: number = 0): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** A triangle with a two-metre reference edge and a +Z face normal. */
function marker(): IAutoMovieMesh {
  return {
    positions: [0, 0, 0, 2, 0, 0, 0, 1, 0],
    indices: [0, 1, 2], normals: null, uvs: null, skin: null,
  };
}

function primitive(node: Node): Primitive {
  return node.getMesh()!.listPrimitives()[0]!;
}

/** Apply a column-major affine transform to a point or a rigid normal. */
function apply(
  matrix: readonly number[],
  [x, y, z]: vec3,
  w: 0 | 1,
): vec3 {
  const out: vec3 = [0, 0, 0];
  for (let i: number = 0; i < 3; ++i)
    out[i] = matrix[i]! * x + matrix[4 + i]! * y + matrix[8 + i]! * z + matrix[12 + i]! * w;
  return out;
}

/** All fixture coordinates, half-turns and blends are exact dyadic values. */
function check(id: string, actual: vec3, expected: vec3): void {
  const distance: number = Math.hypot(
    actual[0] - expected[0], actual[1] - expected[1], actual[2] - expected[2],
  );
  assert.ok(nclose(distance, 0, 0), `${id} at distance ${distance}, got ${actual} expected ${expected}`);
}

/** Evaluate the imported relative position target before the glTF joint blend. */
function skinnedPoint(node: Node, vertex: number): vec3 {
  const mesh: Primitive = primitive(node);
  const point: vec3 = mesh.getAttribute("POSITION")!.getElement(vertex, [0, 0, 0]);
  for (const [i, target] of mesh.listTargets().entries()) {
    const delta: vec3 = target.getAttribute("POSITION")!.getElement(vertex, [0, 0, 0]);
    const amount: number = node.getWeights()[i] ?? 0;
    for (let axis: number = 0; axis < 3; ++axis)
      point[axis] = point[axis]! + amount * delta[axis]!;
  }
  const skin: Skin = node.getSkin()!;
  const joints: Node[] = skin.listJoints();
  const inverse: Accessor = skin.getInverseBindMatrices()!;
  const out: vec3 = [0, 0, 0];
  for (const bank of [0, 1]) {
    const weights: Accessor | null = mesh.getAttribute(`WEIGHTS_${bank}`);
    if (!weights) continue;
    const indices: Accessor = mesh.getAttribute(`JOINTS_${bank}`)!;
    const ids: number[] = indices.getElement(vertex, []);
    const amounts: number[] = weights.getElement(vertex, []);
    for (const [slot, weight] of amounts.entries()) {
      if (!weight) continue;
      const index: number = ids[slot]!;
      const local: vec3 = apply(inverse.getElement(index, []), point, 1);
      const world: vec3 = apply(joints[index]!.getWorldMatrix(), local, 1);
      for (let axis: number = 0; axis < 3; ++axis)
        out[axis] = out[axis]! + weight * world[axis]!;
    }
  }
  return out;
}

describe("world geometry after independent glTF import", (): void => {
  test.each(["glb", "gltf"] as const)(
    "retains each opening and outward normal while sharing one window in %s",
    async (format: "glb" | "gltf"): Promise<void> => {
      const facade: IAutoMovieModel = createExportModel();
      const pane: IAutoMovieModelPart = facade.parts[0]!;
      let reads: number = 0;
      const triangles: number[] = [0, 1, 2, 0, 2, 3];
      pane.geometry = {
        type: "mesh",
        mesh: {
          ...marker(),
          positions: [0, 0, 0, 2, 0, 0, 2, 1, 0, 0, 1, 0],
          get indices(): number[] {
            ++reads;
            return triangles;
          },
        },
      };
      // The same two triangles must be realized just once in either generation.
      await reimport(facade, format);
      const oneWindow: number = reads;
      assert.ok(oneWindow > 0);
      reads = 0;
      facade.parts = [];
      for (let floor: number = 0; floor < 2; ++floor)
        for (let bay: number = 0; bay < 3; ++bay) {
          const transform: IAutoMovieTransform = at(3 * bay, 2 * floor, 1);
          if (floor === 1) transform.rotation = { x: 0, y: 1, z: 0, w: 0 };
          facade.parts.push({ ...pane, id: `window/${floor}/${bay}`, transform });
        }
      const result: IImported = await reimport(facade, format);
      assert.equal(reads, oneWindow);
      assert.equal(result.root.listMeshes().length, 1);
      assert.equal(result.root.listMaterials().length, 1);
      assert.equal(result.root.listAccessors().length, 3);
      const copies: Set<Node> = new Set();
      for (const [index, part] of facade.parts.entries()) {
        const node: Node = result.node(part.id);
        copies.add(node);
        const mesh: Primitive = primitive(node);
        const face: number = index < 3 ? 1 : -1;
        const corner: vec3 = mesh.getAttribute("POSITION")!.getElement(2, [0, 0, 0]);
        const normal: vec3 = mesh.getAttribute("NORMAL")!.getElement(2, [0, 0, 0]);
        check(part.id, apply(node.getWorldMatrix(), corner, 1), [
          [2, 5, 8, -2, 1, 4][index]!, face === 1 ? 1 : 3, 1,
        ]);
        check(part.id, apply(node.getWorldMatrix(), normal, 0), [0, 0, face]);
      }
      assert.equal(copies.size, 6);
    },
  );

  test.each(["glb", "gltf"] as const)(
    "composes vehicle travel with only the driven wheel's turn in %s",
    async (format: "glb" | "gltf"): Promise<void> => {
      const vehicle: IAutoMovieModel = createExportModel();
      const wheel: IAutoMovieModelPart = vehicle.parts[0]!;
      wheel.geometry = { type: "mesh", mesh: marker() };
      vehicle.parts = [
        { ...wheel, id: "idle", transform: at(-3, 1) },
        { ...wheel, id: "drive", transform: at(3, 1) },
      ];
      const sampled: Set<string> = new Set();
      const result: IImported = await reimport(vehicle, format, {
        id: "roll", duration: 1,
        channels: [
          { source: ["model", vehicle.id], path: "translation",
            interpolation: "LINEAR", times: [0, 0.5, 1] },
          { source: ["model", vehicle.id, "part", "drive"], path: "rotation",
            interpolation: "STEP", times: [0, 0.5, 1] },
        ],
        sample(t: number, side: "before" | "at" | "after"): number[][] {
          const key: string = `${t}/${side}`;
          assert.ok(!sampled.has(key), `Repeated source sample ${key}`);
          sampled.add(key);
          const turned: boolean = (t > 0.5 || (t === 0.5 && side !== "before"))
            && (t < 1 || side === "before");
          return [[0, 0, Math.min(4 * t, 1 + 2 * t)], turned ? [0, 0, 1, 0] : [0, 0, 0, 1]];
        },
      });
      const idle: Node = result.node("idle");
      const drive: Node = result.node("drive");
      assert.equal(idle.getMesh(), drive.getMesh());
      const tip: vec3 = primitive(drive).getAttribute("POSITION")!.getElement(1, [0, 0, 0]);
      const [animation]: Animation[] = result.root.listAnimations();
      assert.ok(animation);
      for (const sample of [2, 0, 1, 2, 1]) {
        for (const channel of animation.listChannels()) {
          const sampler: AnimationSampler = channel.getSampler()!;
          const target: Node = channel.getTargetNode()!;
          const output: Accessor = sampler.getOutput()!;
          assert.ok(nclose(sampler.getInput()!.getScalar(sample), sample / 2, 0));
          if (channel.getTargetPath() === "translation") {
            assert.equal(sampler.getInterpolation(), "LINEAR");
            target.setTranslation(output.getElement(sample, [0, 0, 0]));
          } else {
            assert.equal(channel.getTargetPath(), "rotation");
            assert.equal(sampler.getInterpolation(), "STEP");
            target.setRotation(output.getElement(sample, [0, 0, 0, 0]));
          }
        }
        const z: number = [0, 2, 3][sample]!;
        check("idle", apply(idle.getWorldMatrix(), tip, 1), [-1, 1, z]);
        check("drive", apply(drive.getWorldMatrix(), tip, 1), [sample === 1 ? 1 : 5, 1, z]);
      }
    },
  );

  test.each(["glb", "gltf"] as const)(
    "keeps the animal's weighted tail hinge editable and exposes a wrong bind in %s",
    async (format: "glb" | "gltf"): Promise<void> => {
      const animal: IAutoMovieModel = createExportModel();
      const link: IAutoMovieModelPart = animal.parts[0]!;
      const coat: IAutoMovieMesh = marker();
      animal.parts = [
        { ...link, id: "rump", transform: at(1), geometry: { type: "mesh", mesh: marker() } },
        { ...link, id: "tail", transform: at(5), geometry: { type: "mesh", mesh: marker() } },
        { ...link, id: "coat", transform: at(3), geometry: { type: "mesh", mesh: coat } },
      ];
      // Reverse the palette relative to part order. Only the tail moved from bind.
      coat.partSkin = {
        joints: ["tail", "rump"], binds: [at(3), at(1)],
        boneIndices: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
        weights: [1, 0, 0, 0, 0.75, 0.25, 0, 0, 1, 0, 0, 0],
      };
      const result: IImported = await reimport(animal, format);
      const surface: Node = result.node("coat");
      const hinge: Node = result.node("tail", "hierarchy");
      check("tail pivot", hinge.getWorldTranslation(), [5, 0, 0]);
      // The middle vertex follows the tail by 3/4 of its two-metre shift.
      check("coat", skinnedPoint(surface, 1), [6.5, 0, 0]);
      hinge.setRotation([0, 1, 0, 0]);
      check("rump", skinnedPoint(surface, 0), [3, 0, 0]);
      check("tail", skinnedPoint(surface, 2), [5, 1, 0]);
      check("coat", skinnedPoint(surface, 1), [3.5, 0, 0]);
      const inverse: Accessor = surface.getSkin()!.getInverseBindMatrices()!;
      const corrupt: number[] = inverse.getElement(0, []);
      corrupt[12] = corrupt[12]! + 2;
      inverse.setElement(0, corrupt);
      // A two-metre local error reverses with the hinge. The seam loses 1.5 m.
      check("wrong tail bind", skinnedPoint(surface, 1), [2, 0, 0]);
      check("unchanged rump", skinnedPoint(surface, 0), [3, 0, 0]);
    },
  );

  test.each(["glb", "gltf"] as const)(
    "edits a humanoid's joint and shape together and detects a dropped bank in %s",
    async (format: "glb" | "gltf"): Promise<void> => {
      const person: IAutoMovieModel = createExportModel();
      const names: AutoMovieHumanoidBone[] = ["hips", "spine", "chest", "neck", "head"];
      person.skeleton = {
        id: "figure",
        bones: names.map((bone: AutoMovieHumanoidBone, i: number): IAutoMovieBone => ({
          bone, parent: names[i - 1] ?? null, rest: at(i === 0 ? 1 : 0.5), constraint: null,
        })),
      };
      const face: IAutoMovieMesh = marker();
      person.parts[0]!.transform = at(3);
      person.parts[0]!.geometry = { type: "mesh", mesh: face };
      face.targets = [
        { name: "lift", indices: [1], positions: [0, 0, 2], normals: null },
      ];
      face.skin = {
        joints: names, influences: 8,
        boneIndices: [0, 1, 2].flatMap((): number[] => [0, 1, 2, 3, 4, 0, 0, 0]),
        weights: [0, 1, 2].flatMap((): number[] => [0.125, 0.125, 0.0625, 0.0625, 0.625, 0, 0, 0]),
      };
      const result: IImported = await reimport(person, format);
      const surface: Node = result.node(person.parts[0]!.id);
      const head: Node = result.node("head", "hierarchy");
      check("head", head.getWorldTranslation(), [3, 0, 0]);
      check("rest", skinnedPoint(surface, 1), [5, 0, 0]);
      surface.setWeights([0.5]);
      check("lift", skinnedPoint(surface, 1), [5, 0, 1]);
      // Head turns (5,0,1) to (1,0,-1) about x=3. Its share is five eighths.
      head.setRotation([0, 1, 0, 0]);
      check("turned lift", skinnedPoint(surface, 1), [2.5, 0, -0.25]);
      check("outside sparse target", skinnedPoint(surface, 2), [3, 1, 0]);
      surface.setWeights([0]);
      check("turn alone", skinnedPoint(surface, 1), [2.5, 0, 0]);
      surface.setWeights([0.5]);
      primitive(surface).setAttribute("JOINTS_1", null).setAttribute("WEIGHTS_1", null);
      // Dropping the second set leaves just the stationary three eighths.
      check("missing set", skinnedPoint(surface, 1), [1.875, 0, 0.375]);
    },
  );
});
