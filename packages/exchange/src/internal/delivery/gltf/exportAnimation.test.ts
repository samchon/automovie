import assert from "node:assert/strict";
import type {
  IAutoMovieClip,
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportModel,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieExternalModelInspection,
  IAutoMovieModel,
} from "@automovie/interface";
import { type Animation, type AnimationSampler, type Document, type TypedArray, WebIO } from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieExport, AutoMovieIngestExternalModel } from "../../../index";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";
import { createExportModel } from "../../test/export/createExportModel";

const request: IAutoMovieExportModel = {
  type: "model", model: "model-1", revision: "revision",
  evaluation: { type: "clips", clips: [{ id: "move", name: "travel", start: 0, end: 1 }] },
  target: { format: "glb", recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
  required: ["animation"], budgets: [],
  allow: [{ feature: "geometry", loss: "approximated", source: null }],
  limits: { outputBytes: 100000, captureBytes: 1024, samples: 100 },
};

const root: IAutoMovieExportSource.IChannel = {
  source: ["model", "model-1"], path: "translation", interpolation: "LINEAR", times: [0, 0.25, 1],
};

async function prepare(
  binding: IAutoMovieExportSource.IClip,
  options: IAutoMovieExportModel = request,
  model: IAutoMovieModel = createExportModel(),
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const result: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: options, source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "revision", basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
      models: [model], clips: [binding], production: null, resources: [], outcomes: [], scenes: [],
      release(): void {},
    }) },
  });
  assert.ok(result.success);
  return result.value.prepare();
}

async function read(
  binding: IAutoMovieExportSource.IClip,
  options: IAutoMovieExportModel = request,
  model?: IAutoMovieModel,
): Promise<Document> {
  const result: Awaited<ReturnType<typeof prepare>> = await prepare(binding, options, model);
  assert.ok(result.success, JSON.stringify(result));
  const delivery: ReturnType<typeof result.value.write> = result.value.write();
  assert.ok(delivery.success);
  const files: readonly IAutoMovieExportFile[] = delivery.value.files;
  await checkGltfFiles(files);
  if (options.evaluation.type === "clips") {
    const inspection: IAutoMovieExternalModelInspection = AutoMovieIngestExternalModel.inspectBytes({
      path: files[0]!.name, bytes: files[0]!.bytes, profile: "gltf-motion-v1",
    });
    assert.equal(inspection.motion!.takes.length, options.evaluation.clips.length);
    for (const [index, clip] of options.evaluation.clips.entries()) {
      const take: IAutoMovieClip = inspection.motion!.takes[index]!;
      assert.equal(take.name, clip.name ?? clip.id);
      assert.equal(take.duration, clip.end - clip.start);
      assert.equal(take.tracks.length, binding.channels!.length);
      assert.equal(take.loop, "none");
    }
  }
  return new WebIO().readBinary(files[0]!.bytes);
}

describe("local glTF animation channels", (): void => {
  test.each([7, 13])("charges each distinct dyadic probe once from frame %i", async (frame: number): Promise<void> => {
    const start: number = frame / (24000 / 1001);
    const seen: number[] = [];
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 2, channels: [{ ...root, interpolation: "sampled", times: [] }],
      sample(time: number): number[][] {
        seen.push(time);
        return [[(time - start) ** 2, 0, 0]];
      },
    }, {
      ...request, limits: { ...request.limits, samples: 19 },
      evaluation: { type: "clips", clips: [{ id: "move", start, end: start + 1 }] },
      allow: [...request.allow, { feature: "animation", loss: "baked", source: null },
        { feature: "timing", loss: "approximated", source: null }],
      // Chord error over length h for x=t² is h²/4. Four subintervals
      // require 17 distinct instants and two endpoint side evaluations.
      budgets: [{ feature: "animation", metric: "position-m", maximum: 0.016, coverage: "sampled" }],
    });
    assert.ok(plan.success, JSON.stringify(plan));
    plan.value.dispose();
    assert.equal(seen.length, 19);
    assert.equal(new Set(seen).size, 17);
  });

  test.each([0, Number.EPSILON])("keeps exact keys and charges observed evaluation noise to a budget of %d", async (maximum: number): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [{ ...root, times: [0, 1] }, { ...root, path: "scale", times: [0, 0.1, 1] }],
      sample(t: number): number[][] { return [[1 - t + 3 * t, 0, 0], [1, 1, 1]]; },
    }, {
      ...request, allow: [...request.allow, { feature: "timing", loss: "approximated", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum, coverage: "sampled" }],
    });
    if (plan.success) plan.value.dispose();
    const outcome: IAutoMovieExportOutcome = (plan.success ? plan.value.report : plan.value).outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "animation" && item.source.at(-1) === "translation")!;
    assert.equal(outcome.status, "preserved");
    const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
    assert.ok(evidence.type === "measured" && evidence.bound === null);
    assert.equal(evidence.maximum, Number.EPSILON);
    assert.equal(plan.success, maximum !== 0);
    if (!plan.success) assert.deepEqual(plan.errors.map((error: IAutoMovieExportError): unknown[] =>
      [error.kind, error.value]), [["loss", Number.EPSILON]]);
  });

  test.each(["dispose", "revision", "derivative", "abort"])("stops provider reads immediately after %s", async (cause: string): Promise<void> => {
    const signal: { aborted: boolean } = { aborted: false };
    const calls: string[] = [];
    let revision: string = "revision";
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1, channels: [{
        ...root, interpolation: "CUBICSPLINE", times: [0, 1],
        derivative(): number[] {
          calls.push("derivative");
          revision = "replaced";
          return [1, 0, 0];
        },
      }],
      sample(t: number, side: "at" | "before" | "after"): number[][] {
        calls.push(side);
        if (cause === "dispose") admission.dispose();
        if (cause === "revision") revision = "replaced";
        if (cause === "abort") signal.aborted = true;
        return [[t, 0, 0]];
      },
    };
    const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request, source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
        get revision(): string { return revision; },
        basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [createExportModel()], clips: [binding], production: null, resources: [], outcomes: [], scenes: [],
        release(): void { calls.push("release"); },
      }) },
    });
    assert.ok(admitted.success);
    const admission: IAutoMovieExportAdmission = admitted.value;
    const plan: Awaited<ReturnType<typeof admission.prepare>> = await admission.prepare(undefined, signal);
    if (plan.success) plan.value.dispose();
    assert.deepEqual(calls, cause === "derivative" ? ["at", "after", "at", "before", "derivative", "release"] : ["at", "release"]);
    assert.ok(!plan.success);
    assert.deepEqual(plan.errors.map((error: IAutoMovieExportError): string => error.kind),
      [cause === "abort" ? "cancelled" : "revision"]);
  });

  test("accepts an exact two-degree arc at another channel's quarter-second cut", async (): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [root, { ...root, path: "rotation", times: [0, 1] }],
      sample(t: number): number[][] {
        const half: number = t * Math.PI / 180;
        return [[t, 0, 0], [0, 0, Math.sin(half), Math.cos(half)]];
      },
    }, { ...request, limits: { ...request.limits, samples: 7 },
      allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }],
      // The angle's error from independently rounding sine and cosine
      // is below 4 ulps of the small sine. A linear chord misses by ~1.7e-7.
      budgets: [{ feature: "animation", metric: "angle-rad", maximum: 4 / 536870912, coverage: "sampled" }],
    });
    assert.ok(plan.success, JSON.stringify(plan));
    plan.value.dispose();
  });
  test.each(["LINEAR", "CUBICSPLINE", "STEP"] as const)("retains a contradictory %s observation supplied for another channel", async (law: "LINEAR" | "CUBICSPLINE" | "STEP"): Promise<void> => {
    const seen: Set<string> = new Set();
    const direct: boolean = law !== "STEP";
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1,
      channels: [
        { ...root, interpolation: law, times: [0, 1], derivative: (): number[] => [1, 0, 0] },
        { ...root, path: "rotation", times: direct ? [0, 0.5, 1] : [], interpolation: direct ? "LINEAR" : "sampled" },
      ],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        assert.ok(!seen.has(t + side));
        seen.add(t + side);
        return [[direct ? t * t : t === 0.5 ? 1 : 0, 0, 0], [0, 0, 0, 1]];
      },
    }, { ...request,
      allow: [...request.allow, { feature: "animation", loss: "approximated", source: null },
        { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 1, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 0, coverage: "sampled" }],
    });
    if (plan.success) plan.value.dispose();
    assert.ok(!plan.success);
    assert.equal(plan.errors[0]!.kind, "binding");
    assert.equal(plan.errors[0]!.value, 0.5);
    assert.equal(seen.size, 7);
    const observation: IAutoMovieExportOutcome["evidence"][number] = plan.value.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "animation" && item.source.at(-1) === "translation")!.evidence[0]!;
    assert.ok(observation.type === "measured" && observation.bound === null);
    assert.equal(observation.maximum, direct ? 0.25 : 1);
    assert.deepEqual(observation.witness.slice(0, 4), ["observed-curve", law, "local-second", "0.5"]);
  });

  test("charges an additional opaque observation against its own sampled curve", async (): Promise<void> => {
    const calls: Set<string> = new Set();
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1,
      channels: [
        { ...root, interpolation: "sampled", times: [] },
        { ...root, path: "scale", interpolation: "sampled", times: [0, 0.5, 1] },
      ],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        assert.ok(!calls.has(t + side));
        calls.add(t + side);
        return [[t === 0.125 ? 0.5 : 0, 0, 0], [1, 1, 1]];
      },
    }, { ...request, allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 0.125, coverage: "sampled" },
        { feature: "animation", metric: "scale", maximum: 0, coverage: "sampled" }],
    });
    if (plan.success) plan.value.dispose();
    assert.ok(!plan.success);
    assert.equal(plan.errors[0]!.kind, "loss");
    assert.equal(plan.errors[0]!.value, 0.5);
    assert.equal(calls.size, 13);
  });

  test("refuses cancellation that reverses the shortest arc after binary32 encoding", async (): Promise<void> => {
    // (1,4,1) and (1,1,-5) are orthogonal. Add 2^-40 of the
    // first unit vector to the second to select one of the arcs.
    const a: number[] = [1, 4, 1, 0].map((x: number): number => x / Math.sqrt(18));
    const b: number[] = [1, 1, -5, 0].map((x: number, i: number): number => x / Math.sqrt(27) + a[i]! / 1099511627776);
    const dot: number = a.reduce((sum: number, x: number, i: number): number => sum + x * b[i]!, 0);
    assert.ok(Math.abs(dot - 1 / 1099511627776) <= 2 * Number.EPSILON);
    assert.ok(a.reduce((sum: number, x: number, i: number): number => sum + Math.fround(x) * Math.fround(b[i]!), 0) < 0);
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [{ ...root, path: "rotation", times: [0, 1] }],
      sample(t: number): number[][] { return [t === 0 ? a : b]; },
    }, { ...request, allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }] });
    assert.ok(!plan.success && plan.errors[0]!.kind === "interval" && plan.errors[0]!.value === 1);
  });
  test("a declared affine law alone cannot certify the evaluator between its keys", async (): Promise<void> => {
    const result: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [{ ...root, times: [0, 1] }],
      sample: (time: number): number[][] => [[time * time, 0, 0]],
    }, { ...request, budgets: [{ feature: "animation", metric: "position-m", maximum: 0, coverage: "continuous" }] });
    if (result.success) result.value.dispose();
    assert.ok(!result.success && result.errors[0]!.kind === "loss");
    const evidence: IAutoMovieExportOutcome["evidence"][number] = result.value.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "animation")!.evidence[0]!;
    assert.ok(evidence.type === "measured" && evidence.bound === null);
    assert.deepEqual(evidence.witness.slice(0, 2), ["declared-curve", "LINEAR"]);
  });

  test.each([0, 1e-50] as const)("refuses a rotation with an unresolved half-turn at dot %s", async (dot: number): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [{ ...root, path: "rotation", times: [0, 1] }],
      sample: (t: number): number[][] => [t ? [1, 0, 0, dot] : [0, 0, 0, 1]],
    }, { ...request, allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }] });
    if (plan.success) plan.value.dispose();
    assert.ok(!plan.success && plan.errors[0]!.kind === "interval");
  });

  test("a depleted refinement budget cannot diagnose an undeclared discontinuity", async (): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [{ ...root, interpolation: "sampled", times: [0, 1] }],
      sample: (time: number): number[][] => [[time < 0.375 ? 0 : 1, 0, 0]],
    }, { ...request, limits: { ...request.limits, samples: 12 },
      allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 0.125, coverage: "sampled" }],
    });
    assert.ok(!plan.success);
    assert.equal(plan.errors[0]!.kind, "capacity");
    assert.equal(plan.errors[0]!.value, 13);
    assert.match(JSON.stringify(plan.errors[0]), /unresolved/i);
    assert.doesNotMatch(JSON.stringify(plan.errors[0]), /jump|discontinuity/i);
  });
  test("authorizes only a sampled angular bound for a turn just short of 180 degrees", async (): Promise<void> => {
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1,
      channels: [{ ...root, path: "rotation", times: [0, 1] }],
      sample(t: number): number[][] {
        const angle: number = t * (Math.PI / 2 - 0.0001);
        return [[0, -Math.sin(angle), 0, -Math.cos(angle)]];
      },
    };
    const options: IAutoMovieExportModel = {
      ...request,
      allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }],
      budgets: [{ feature: "animation", metric: "angle-rad", maximum: 0.000001, coverage: "sampled" }],
    };
    const doc: Document = await read(binding, options);
    const rotations: TypedArray = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!.getOutput()!.getArray()!;
    const angle: number = 2 * Math.atan2(Math.abs(rotations[5]!), Math.abs(rotations[7]!));
    // Each rounded unit quaternion component has relative error at most
    // 2^-24. Chord-to-angle amplification over this small perturbation is < 3.
    assert.ok(Math.abs(angle - (Math.PI - 0.0002)) < 3 / 16777216);
    const rejection: Awaited<ReturnType<typeof prepare>> = await prepare(binding, {
      ...options,
      budgets: [{ ...options.budgets[0]!, coverage: "continuous" }],
    });
    assert.ok(!rejection.success && rejection.errors[0]!.kind === "loss");
  });

  test("refuses invalid targets and collapsed key intervals without unsupported writes", async (): Promise<void> => {
    let calls: number = 0;
    for (const channels of [
      [root, root],
      [{ ...root, times: [0, 0.5, 0.5] }],
      [{ ...root, source: ["model", "absent"] }],
      [{ ...root, interpolation: "CUBICSPLINE" as const }],
    ]) {
      const failure: Awaited<ReturnType<typeof prepare>> = await prepare({
        id: "move", duration: 1, channels, sample: (): number[][] => { ++calls; return []; },
      });
      assert.ok(!failure.success && failure.errors[0]!.kind === "binding");
    }
    assert.equal(calls, 0);
    const collapsed: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1,
      channels: [{ ...root, times: [0.5, 0.5 + Number.EPSILON] }],
      sample: (): number[][] => [[0, 0, 0]],
    });
    assert.ok(!collapsed.success && collapsed.errors[0]!.kind === "interval");
  });

  test("keeps mixed static failures ordered across channels without touching a live sampler", async (): Promise<void> => {
    const failure: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [
        { ...root, times: [0.5, 0.5 + Number.EPSILON] },
        { ...root, path: "rotation", interpolation: "sampled" },
        { ...root, source: ["model", "missing"] },
      ],
      sample(): never { throw new Error("unexpected live sample"); },
    });
    assert.ok(!failure.success);
    assert.deepEqual(failure.errors.slice(0, 3).map((error: IAutoMovieExportError): [string, string, string | number | null] =>
      [error.kind, error.path, error.value]), [
      ["interval", "clips", 0.5 + Number.EPSILON],
      ["loss", "animation", "angle-rad"],
      ["binding", "clips", '["model","missing"]'],
    ]);
  });

  test("carries cubic rates per second through an offset nonuniform clip", async (): Promise<void> => {
    const calls: string[] = [];
    const doc: Document = await read({
      id: "move", duration: 2,
      channels: [{
        ...root, interpolation: "CUBICSPLINE", times: [0, 0.5, 2],
        derivative(time: number, side: "before" | "after"): number[] {
          calls.push(time + side);
          return [3 * time * time, 0, 0];
        },
      }],
      sample: (t: number): number[][] => [[t * t * t, 0, 0]],
    }, {
      ...request, evaluation: { type: "clips", clips: [{ id: "move", start: 0.25, end: 2 }] },
    });
    const sampler: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!;
    assert.equal(sampler.getInterpolation(), "CUBICSPLINE");
    assert.deepEqual(sampler.getInput()!.getArray(), Float32Array.of(0, 0.25, 1.75));
    const data: TypedArray = sampler.getOutput()!.getArray()!;
    assert.equal(data.length, 27);
    assert.deepEqual(calls, ["0.25after", "0.5before", "0.5after", "2before"]);
    // Midpoint of [0.5, 2] has Hermite basis [1/2, 1/8, 1/2, -1/8].
    const midpoint: number = 0.5 * (data[12]! + data[21]!) + 1.5 / 8 * (data[15]! - data[18]!);
    assert.equal(midpoint, 125 / 64);
  });

  test("charges timing displacement to the actual local position error", async (): Promise<void> => {
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1, channels: [{ ...root, times: [0, 0.1, 1] }],
      sample: (t: number): number[][] => [[Math.min(10 * t, 1), 0, 0]],
    };
    const result: Awaited<ReturnType<typeof prepare>> = await prepare(binding, {
      ...request,
      allow: [...request.allow, { feature: "timing", loss: "approximated", source: null },
        { feature: "animation", loss: "approximated", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 0, coverage: "continuous" }],
    });
    assert.ok(!result.success);
    const item: IAutoMovieExportOutcome = result.value.outcomes.find((row: IAutoMovieExportOutcome): boolean => row.feature === "animation")!;
    const evidence: IAutoMovieExportOutcome["evidence"][number] = item.evidence[0]!;
    assert.ok(evidence.type === "measured");
    const expected: number = 1 - 0.1 / (13421773 / 134217728);
    assert.ok(Math.abs(evidence.maximum - expected) <= Number.EPSILON);
    assert.equal(evidence.bound, null);
    assert.deepEqual(evidence.witness.slice(0, 2), ["declared-curve", "LINEAR"]);
  });

  test("keeps repeated spans independent and associates local budgets with the correct property", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    model.parts[0]!.geometry = { type: "mesh", mesh: {
      indices: [0, 1, 2], positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, skin: null, uvs: null,
      targets: [{ name: "open", positions: [0, 0, 1], indices: [2], normals: null }],
    } };
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1,
      channels: [root, { ...root, source: [...root.source, "part", "part-1"], path: "weights" }],
      sample: (t: number): number[][] => [[t * 4, 0, 0], [1 - t]],
    };
    const options: IAutoMovieExportModel = {
      ...request,
      evaluation: { type: "clips", clips: [
        { id: "move", name: "return", start: 0.5, end: 1 },
        { id: "move", name: "depart", start: 0, end: 0.5 },
      ] },
      budgets: [
        { feature: "animation", metric: "position-m", maximum: 0, coverage: "continuous" },
        { feature: "animation", metric: "weight", maximum: 0, coverage: "continuous" },
      ],
    };
    const unsupported: Awaited<ReturnType<typeof prepare>> = await prepare(binding, options, model);
    assert.ok(!unsupported.success);
    assert.deepEqual(unsupported.errors.map((error: IAutoMovieExportError): string => error.kind), ["loss", "loss", "loss", "loss"]);
    const doc: Document = await read(binding, {
      ...options, budgets: options.budgets.map((budget: IAutoMovieExportOptions.IBudget): IAutoMovieExportOptions.IBudget =>
        ({ ...budget, coverage: "sampled" })),
    }, model);
    const animations: Animation[] = doc.getRoot().listAnimations();
    assert.deepEqual(animations.map((item: Animation): string => item.getName()), ["return", "depart"]);
    const [move, expression]: AnimationSampler[] = animations[0]!.listSamplers();
    assert.deepEqual(move!.getOutput()!.getArray(), Float32Array.of(2, 0, 0, 4, 0, 0));
    assert.deepEqual(expression!.getOutput()!.getArray(), Float32Array.of(0.5, 0));
    assert.equal(animations[1]!.listSamplers()[0]!.getOutput()!.getArray()![0], 0);
  });

  test("seeks once per time and side, detaches scratch and keeps antipodal keys on one hemisphere", async (): Promise<void> => {
    const calls: string[] = [];
    const position: Float64Array = new Float64Array(3);
    const orientation: Float64Array = new Float64Array(4);
    const doc: Document = await read({
      id: "move", duration: 1, channels: [root, { ...root, path: "rotation" }],
      sample(seconds: number, side: "before" | "at" | "after"): Float64Array[] {
        calls.push(seconds + side);
        position[0] = seconds * 4;
        orientation[3] = seconds === 0.25 ? -1 : 1;
        return [position, orientation];
      },
    });
    assert.deepEqual(calls, ["0at", "0after", "0.25at", "0.25before", "0.25after", "1at", "1before"]);
    const animation: Animation = doc.getRoot().listAnimations()[0]!;
    assert.equal(animation.getName(), "travel");
    const [move, turn]: AnimationSampler[] = animation.listSamplers();
    assert.equal(move!.getInput(), turn!.getInput());
    assert.deepEqual(move!.getOutput()!.getArray(), Float32Array.of(0, 0, 0, 1, 0, 0, 4, 0, 0));
    const rotations: TypedArray = turn!.getOutput()!.getArray()!;
    assert.equal(rotations.length, 12);
    for (const i of [3, 7, 11]) assert.equal(rotations[i], 1);
  });

  test.each(["LINEAR", "CUBICSPLINE", "sampled"] as const)("rejects a jump before %s encoding or refinement", async (interpolation: "LINEAR" | "CUBICSPLINE" | "sampled"): Promise<void> => {
    const calls: string[] = [];
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 2, channels: [{
        ...root, interpolation, times: [0, 1, 2],
        derivative: (): number[] => [1, 0, 0],
      }],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        calls.push(t + side);
        return [[t < 1 || (t === 1 && side === "before") ? t : t + 5, 0, 0]];
      },
    };
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare(binding, {
      ...request, evaluation: { type: "clips", clips: [{ id: "move", start: 0, end: 2 }] },
      allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", coverage: "sampled", maximum: 0.125 }],
    });
    if (plan.success) plan.value.dispose();
    assert.ok(!plan.success);
    assert.equal(plan.errors[0]!.kind, "interval");
    assert.equal(plan.errors[0]!.value, 1);
    assert.ok(calls.includes("1before") && calls.length <= 5);
  });

  test("retains the terminal step and refuses a fractional-frame shift or a left-owned jump", async (): Promise<void> => {
    function step(cut: number, left: boolean): IAutoMovieExportSource.IClip {
      return {
        id: "move", duration: 1,
        channels: [{ ...root, interpolation: "STEP", times: [0, cut, 1] }],
        sample(seconds: number, side: "before" | "at" | "after"): number[][] {
          const before: boolean = side === "before" || (side === "at" && left);
          return [[seconds < cut || (seconds === cut && before) ? 0 : seconds === 1 && !before ? 2 : 1, 0, 0]];
        },
      };
    }
    const doc: Document = await read(step(0.5, false));
    const sampler: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!;
    assert.equal(sampler.getInterpolation(), "STEP");
    assert.deepEqual(sampler.getOutput()!.getArray(), Float32Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0));
    for (const binding of [step(3 * 1001 / 24000, false), step(0.5, true)]) {
      const failure: Awaited<ReturnType<typeof prepare>> = await prepare(binding);
      assert.ok(!failure.success && failure.errors[0]!.kind === "interval");
    }
  });

  test("accepts antipodal STEP limits but refuses a changed orientation", async (): Promise<void> => {
    const options: IAutoMovieExportModel = {
      ...request,
      allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }],
      // Unit components round by at most 2^-24 each. The chord of the
      // normalized vectors is at most twice the vector rounding error.
      budgets: [{ feature: "animation", metric: "angle-rad", maximum: 1e-6, coverage: "sampled" }],
    };
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1,
      channels: [{ ...root, path: "rotation", interpolation: "STEP" }],
    };
    // A four-degree yaw is unit length analytically. Rounding can still
    // change its low bits if only one copy is normalized a second time.
    const yaw: number[] = [0, Math.sin(Math.PI / 90), 0, Math.cos(Math.PI / 90)];
    for (const [input, length] of [[yaw, 1], [[1, 2, 3, 4], Math.sqrt(30)]] as const) {
      const opposite: number[] = input.map((value: number): number => -value);
      const doc: Document = await read({
        ...binding,
        sample(_time: number, side: "before" | "at" | "after"): readonly ArrayLike<number>[] {
          return [side === "before" ? opposite : input];
        },
      }, options);
      const sampler: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!;
      assert.equal(sampler.getInterpolation(), "STEP");
      const values: TypedArray = sampler.getOutput()!.getArray()!;
      assert.equal(values.length, 12);
      for (let i: number = 0; i < values.length; ++i)
        assert.equal(values[i], Math.fround(input[i % 4]! / length));
    }
    const rejection: Awaited<ReturnType<typeof prepare>> = await prepare({
      ...binding,
      sample(_time: number, side: "before" | "at" | "after"): number[][] {
        return [side === "before" ? [-1, -2, -3, -3] : [1, 2, 3, 4]];
      },
    }, options);
    assert.ok(!rejection.success && rejection.errors[0]!.kind === "interval");
  });

  test("holds a sampled state without leaving an animation on the node", async (): Promise<void> => {
    const doc: Document = await read({
      id: "move", duration: 1, channels: [root], sample: (t: number): number[][] => [[t * 4, 0, 0]],
    }, {
      ...request, evaluation: { type: "snapshot", clip: "move", seconds: 0.75 },
      allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
    });
    assert.equal(doc.getRoot().listAnimations().length, 0);
    assert.equal(doc.getRoot().listNodes()[0]!.getTranslation()[0], 3);
  });

  test("shares exact samples across adaptive tracks separated by a sparse direct track", async (): Promise<void> => {
    const calls: Set<string> = new Set();
    const borrowed: number[][] = [[0, 0, 0], [0, 0, 0, 1], [1, 1, 1]];
    const doc: Document = await read({
      id: "move", duration: 1, channels: [
        { ...root, interpolation: "sampled", times: [] },
        { ...root, path: "rotation" },
        { ...root, interpolation: "sampled", path: "scale", times: [] },
      ],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        assert.ok(!calls.has(t + side));
        calls.add(t + side);
        borrowed[0]![0] = t * t;
        borrowed[2]![1] = 2 - t * t;
        return borrowed;
      },
    }, {
      ...request, allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      limits: { ...request.limits, samples: 21 },
      budgets: [
        { feature: "animation", metric: "position-m", maximum: 1 / 64, coverage: "sampled" },
        { feature: "animation", metric: "scale", maximum: 1 / 64, coverage: "sampled" },
      ],
    });
    const samplers: AnimationSampler[] = doc.getRoot().listAnimations()[0]!.listSamplers();
    assert.equal(calls.size, 21);
    assert.deepEqual(samplers[1]!.getInput()!.getArray(), Float32Array.of(0, 0.25, 1));
    for (let i: number = 0; i <= 4; ++i) {
      assert.equal(samplers[0]!.getOutput()!.getArray()![3 * i], i * i / 16);
      assert.equal(samplers[2]!.getOutput()!.getArray()![3 * i + 1], 2 - i * i / 16);
    }
  });

  test("refines a parabolic trajectory to its chord bound and fails at the hard evaluation limit", async (): Promise<void> => {
    const calls: Set<string> = new Set();
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1, channels: [{ ...root, interpolation: "sampled", times: [] }],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        assert.ok(!calls.has(t + side));
        calls.add(t + side);
        return [[t * t, 0, 0]];
      },
    };
    const options: IAutoMovieExportModel = {
      ...request, allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 1 / 64, coverage: "sampled" }],
    };
    const doc: Document = await read(binding, options);
    const sampler: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!;
    // On [a,b] the interpolation error is (t-a)(b-t), hence max h²/4.
    assert.deepEqual(sampler.getInput()!.getArray(), Float32Array.of(0, 0.25, 0.5, 0.75, 1));
    assert.equal(calls.size, 19);
    assert.ok(calls.delete("0after") && calls.delete("1before"));
    assert.equal(calls.size, 17);
    for (const samples of [16, 17, 18]) {
      calls.clear();
      const failure: Awaited<ReturnType<typeof prepare>> = await prepare(binding, { ...options, limits: { ...options.limits, samples } });
      assert.ok(!failure.success && failure.errors[0]!.kind === "capacity");
      assert.equal(calls.size, samples);
    }
  });
});
