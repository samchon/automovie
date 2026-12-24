import { nclose } from "@automovie/config";
import type {
  IAutoMovieExportClips,
  IAutoMovieExportModel,
  IAutoMovieMaterial,
  IAutoMovieMesh,
} from "@automovie/interface";
import { WebIO, type Animation, type Document, type Mesh, type Primitive } from "@gltf-transform/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieExport } from "../../../export";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";

const COLUMNS: number = 20;
const ROWS: number = 30;
const RECORDS: number = 60;

/** Depth of a flag that waves along its length, in metres. */
function depth(x: number, t: number): number {
  return 0.1 * x * Math.sin(2 * Math.PI * (x - t));
}

function flag(t: number, move: (x: number, t: number) => number): IAutoMovieMesh {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row < ROWS; ++row)
    for (let column: number = 0; column < COLUMNS; ++column) {
      const x: number = column / (COLUMNS - 1);
      positions.push(x, row / (ROWS - 1), move(x, t));
      normals.push(0, 0, 1);
      if (row === 0 || column === 0) continue;
      const corner: number = row * COLUMNS + column;
      indices.push(corner - COLUMNS - 1, corner - COLUMNS, corner, corner - COLUMNS - 1, corner, corner - 1);
    }
  return { positions, normals, indices, uvs: null, skin: null };
}

function material(opacity: number): IAutoMovieMaterial {
  return {
    id: "cloth", name: null, baseColor: { r: 0.5, g: 0.25, b: 0.125, a: null, hex: null },
    metallic: 0, roughness: 0.75, emissive: null, opacity, baseColorTexture: null,
  };
}

function surface(move: (x: number, t: number) => number, opacity: number = 1): AutoMovieExport.ISurface {
  return {
    id: "flag", name: null, material: material(opacity), interval: { start: 1, end: 3 },
    times: Array.from({ length: RECORDS }, (_: unknown, k: number): number => 1 + (2 * k) / (RECORDS - 1)),
    sample: (t: number): AutoMovieExport.ISurfaceSample => ({ mesh: flag(t, move) }),
  };
}

const WAVE: IAutoMovieExportClips = { type: "clips", clips: [{ id: "wave", start: 0, end: 2 }] };

function request(evaluation: IAutoMovieExportModel["evaluation"]): IAutoMovieExportModel {
  return {
    type: "model", model: "mast", revision: "1", evaluation,
    target: { format: "glb", recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
    allow: [
      { feature: "geometry", loss: "approximated", source: null },
      { feature: "morph", loss: "approximated", source: null },
      { feature: "animation", loss: "approximated", source: null },
      // Records every 2/59 s have no exact 32-bit second, in which a file keeps its keys.
      { feature: "timing", loss: "approximated", source: null },
      { feature: "animation", loss: "unsupported", source: null },
    ],
    required: ["geometry"],
    budgets: [{ feature: "morph", metric: "position-m", maximum: 0.001, coverage: "sampled" }],
    limits: { captureBytes: 1e8, outputBytes: 1e8, samples: 1000 },
  };
}

async function deliver(
  input: IAutoMovieExportModel,
  entry: AutoMovieExport.ISurface,
): Promise<{ document: Document; features: string[] }> {
  const source = AutoMovieExport.surfaces({
    model: "mast", revision: "1", surfaces: [entry], second: 1, clip: "wave",
  });
  const admitted = AutoMovieExport.admit({ request: input, source });
  if (!admitted.success) assert.fail(JSON.stringify(admitted.errors));
  const prepared = await admitted.value.prepare();
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const delivery = prepared.value.write();
  if (!delivery.success) assert.fail(JSON.stringify(delivery.errors));
  await checkGltfFiles(delivery.value.files);
  return {
    document: await new WebIO().readBinary(delivery.value.files[0]!.bytes),
    features: delivery.value.report.outcomes
      .filter(({ status }) => status === "unsupported").map(({ feature }) => feature),
  };
}

test("draws a waving flag within the budget at every recorded second", async (): Promise<void> => {
  const { document, features } = await deliver(request(WAVE), surface(depth));
  assert.deepEqual(features, []);
  const primitive: Primitive = document.getRoot().listMeshes()[0]!.listPrimitives()[0]!;
  const targets: Float32Array[] = primitive.listTargets().map(
    (target): Float32Array => target.getAttribute("POSITION")!.getArray() as Float32Array);
  assert.ok(targets.length > 1 && targets.length < RECORDS);
  const base: Float32Array = primitive.getAttribute("POSITION")!.getArray() as Float32Array;
  const animation: Animation = document.getRoot().listAnimations()[0]!;
  const sampler = animation.listSamplers()[0]!;
  const times: Float32Array = sampler.getInput()!.getArray() as Float32Array;
  const weights: Float32Array = sampler.getOutput()!.getArray() as Float32Array;
  for (let k: number = 0; k < RECORDS; ++k) {
    const t: number = (2 * k) / (RECORDS - 1);
    let next: number = times.findIndex((time) => time >= t);
    if (next < 0) next = times.length - 1;
    const from: number = Math.max(0, next - 1);
    const u: number = next === 0 ? 0 : Math.min(1, (t - times[from]!) / (times[next]! - times[from]!));
    for (let column: number = 0; column < COLUMNS; ++column) {
      let z: number = base[3 * column + 2]!;
      for (const [slot, target] of targets.entries())
        z += target[3 * column + 2]! * ((1 - u) * weights[from * targets.length + slot]! +
          u * weights[next * targets.length + slot]!);
      // One millimetre of budget and the rounding of the file's 32-bit numbers.
      assert.ok(Math.abs(z - depth(column / (COLUMNS - 1), 1 + t)) <= 0.001 + 1e-6);
    }
  }
});

test("writes a still curtain once and a sheer one with blending", async (): Promise<void> => {
  const { document } = await deliver(request(WAVE), surface((): number => 0, 0.4));
  const meshes: Mesh[] = document.getRoot().listMeshes();
  assert.equal(meshes.length, 1);
  assert.equal(meshes[0]!.listPrimitives()[0]!.listTargets().length, 0);
  const cloth = document.getRoot().listMaterials()[0]!;
  assert.equal(cloth.getAlphaMode(), "BLEND");
  assert.ok(nclose(cloth.getAlpha(), 0.4, 1e-6));
});

test("reports the motion that a single second leaves out", async (): Promise<void> => {
  const { document, features } = await deliver(request({ type: "rest" }), surface(depth));
  assert.equal(document.getRoot().listAnimations().length, 0);
  assert.deepEqual(features, ["animation"]);
});

test("switches between two meshes where a flag tears, and hides the second at rest", async (): Promise<void> => {
  const torn: AutoMovieExport.ISurface = {
    ...surface(depth),
    sample(t: number): AutoMovieExport.ISurfaceSample {
      const mesh: IAutoMovieMesh = flag(t, depth);
      return { mesh: t < 2 ? mesh : { ...mesh, indices: mesh.indices!.slice(3) } };
    },
  };
  const { document, features } = await deliver(request(WAVE), torn);
  assert.deepEqual(features, []);
  const counts: number[] = document.getRoot().listMeshes().map(
    (mesh: Mesh): number => mesh.listPrimitives()[0]!.getIndices()!.getCount());
  assert.equal(counts.length, 2);
  assert.equal(counts[0]! - counts[1]!, 3);
  const scales = document.getRoot().listAnimations()[0]!.listChannels()
    .filter((channel): boolean => channel.getTargetPath() === "scale");
  assert.equal(scales.length, 2);
  for (const [order, channel] of scales.entries()) {
    const sampler = channel.getSampler()!;
    assert.equal(sampler.getInterpolation(), "STEP");
    const times: number[] = Array.from(sampler.getInput()!.getArray()!);
    const values: number[] = Array.from(sampler.getOutput()!.getArray()!);
    // The records at 0.983 s and 1.017 s of the clip have 1 s between them.
    const at = (t: number): number => values[3 * (times.filter((time: number): boolean => time <= t).length - 1)]!;
    assert.deepEqual([at(0), at(1 - 2 ** -20), at(1), at(2)], order === 0 ? [1, 1, 0, 0] : [0, 0, 1, 1]);
  }
  assert.deepEqual(scales.map((channel): number => channel.getTargetNode()!.getScale()[0]), [1, 0]);
});

test("refuses a second outside the record and two materials of one name", (): void => {
  const waving: AutoMovieExport.ISurface = surface(depth);
  const late: IAutoMovieExportModel["evaluation"] = { type: "clips", clips: [{ id: "wave", start: 0, end: 2.5 }] };
  assert.deepEqual(refusals(request(late), [waving]), [["interval", "flag"]]);
  const other: IAutoMovieExportModel["evaluation"] = { type: "clips", clips: [{ id: "fall", start: 0, end: 1 }] };
  assert.deepEqual(refusals(request(other), [waving]), [["interval", "fall"]]);
  assert.deepEqual(
    refusals(request({ type: "rest" }), [waving, { ...waving, id: "pennant", material: material(0.5) }]),
    [["identity", "cloth"]],
  );
});

function refusals(
  input: IAutoMovieExportModel,
  surfaces: AutoMovieExport.ISurface[],
): [string, unknown][] {
  const result = AutoMovieExport.admit({
    request: input,
    source: AutoMovieExport.surfaces({ model: "mast", revision: "1", surfaces, second: 1, clip: "wave" }),
  });
  assert.ok(!result.success);
  return result.errors.map(({ kind, value }): [string, unknown] => [kind, value]);
}
