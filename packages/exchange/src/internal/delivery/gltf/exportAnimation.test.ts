import assert from "node:assert/strict";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportModel,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportReport,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  type Animation,
  type AnimationChannel,
  type AnimationSampler,
  type Document,
  type Node,
  type TypedArray,
  type mat4,
  type vec3,
  type vec4,
  WebIO,
} from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieExport, AutoMovieIngestGltf, type IAutoMovieGltfInspection } from "../../../index";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";
import { createExportModel } from "../../test/export/createExportModel";
import { createSkinRig } from "../../test/export/createSkinRig";
import { sampleGltfChannel } from "../../test/export/sampleGltfChannel";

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
  const plan: Awaited<ReturnType<IAutoMovieExportAdmission["prepare"]>> = await result.value.prepare();
  const warnings: IAutoMovieExportError[] = [...(result.warnings ?? []), ...(plan.warnings ?? [])];
  return warnings.length ? { ...plan, warnings } : plan;
}

/** What the admission and the preparation tell beside the delivery. */
function told(plan: Awaited<ReturnType<typeof prepare>>): [string, string | number | null][] {
  return (plan.warnings ?? []).map(({ kind, value }: IAutoMovieExportError): [string, string | number | null] => [kind, value]);
}

/** Write a delivery that can have findings, and reopen its file. */
async function written(plan: Awaited<ReturnType<typeof prepare>>): Promise<Document> {
  assert.ok(plan.success, JSON.stringify(plan));
  const delivery: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(delivery.success);
  await checkGltfFiles(delivery.value.files);
  return new WebIO().readBinary(delivery.value.files[0]!.bytes);
}

/** Write a delivery that has no finding. */
async function read(
  binding: IAutoMovieExportSource.IClip,
  options: IAutoMovieExportModel = request,
  model?: IAutoMovieModel,
): Promise<Document> {
  const result: Awaited<ReturnType<typeof prepare>> = await prepare(binding, options, model);
  assert.ok(result.success, JSON.stringify(result));
  assert.deepEqual(told(result), []);
  const delivery: ReturnType<typeof result.value.write> = result.value.write();
  assert.ok(delivery.success);
  assert.equal(delivery.warnings, undefined);
  const files: readonly IAutoMovieExportFile[] = delivery.value.files;
  await checkGltfFiles(files);
  if (options.evaluation.type === "clips") {
    const { takes }: IAutoMovieGltfInspection = AutoMovieIngestGltf.inspect(files[0]!.bytes);
    assert.equal(takes.length, options.evaluation.clips.length);
    for (const [index, clip] of options.evaluation.clips.entries()) {
      const take: IAutoMovieClip = takes[index]!;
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
    assert.ok(plan.success, JSON.stringify(plan));
    plan.value.dispose();
    const outcome: IAutoMovieExportOutcome = plan.value.report.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "animation" && item.source.at(-1) === "translation")!;
    assert.equal(outcome.status, "preserved");
    const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
    assert.ok(evidence.type === "measured" && evidence.bound === null);
    assert.equal(evidence.maximum, Number.EPSILON);
    assert.deepEqual(told(plan), maximum === 0 ? [["loss", Number.EPSILON]] : []);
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
  test("accepts the normalized chord that playback takes for a two-degree turn", async (): Promise<void> => {
    const half: number = Math.PI / 180;
    const turn: ReturnType<typeof AutoMovieGeometryQuaternion.prepareSlerp> = AutoMovieGeometryQuaternion.prepareSlerp(
      AutoMovieGeometryQuaternion.identity(), AutoMovieGeometryQuaternion.create(0, 0, Math.sin(half), Math.cos(half)));
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [root, { ...root, path: "rotation", times: [0, 1] }],
      sample(t: number): number[][] {
        const { x, y, z, w }: ReturnType<typeof turn> = turn(t);
        return [[t, 0, 0], [x, y, z, w]];
      },
    }, { ...request, allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }] });
    assert.ok(plan.success, JSON.stringify(plan));
    plan.value.dispose();
    assert.deepEqual(told(plan), []);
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
    assert.ok(plan.success, JSON.stringify(plan));
    plan.value.dispose();
    assert.deepEqual(told(plan), [["binding", 0.5]]);
    assert.equal(seen.size, 7);
    const observation: IAutoMovieExportOutcome["evidence"][number] = plan.value.report.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "animation" && item.source.at(-1) === "translation")!.evidence[0]!;
    assert.ok(observation.type === "measured" && observation.bound === null);
    assert.equal(observation.maximum, direct ? 0.25 : 1);
    assert.deepEqual(observation.witness.slice(0, 4), ["observed-curve", law, "local-second", "0.5"]);
  });

  test.each([
    [false, 1 / 256, 35], [true, 1 / 256, 35],
    [false, 1 / 16, 19], [true, 1 / 16, 19],
  ] as const)("keeps a short excursion, reversed %s, sibling error %s, calls %s", async (
    reverse: boolean, tolerance: number, samples: number,
  ): Promise<void> => {
    // A triangle peaking at 1/8 vanishes at each quarter of the full span.
    // Scale needs eighths or halves (chord error h²/4). For halves the
    // left child reveals the peak but needs eight more observations to
    // verify its three linear pieces. Include both endpoint limits.
    const channels: IAutoMovieExportSource.IChannel[] = [
      { ...root, interpolation: "sampled", times: [] },
      { ...root, path: "scale", interpolation: "sampled", times: [] },
      { ...root, path: "rotation", interpolation: "sampled", times: [] },
    ];
    const calls: Set<string> = new Set();
    const doc: Document = await read({
      id: "move", duration: 1, channels: reverse ? channels.reverse() : channels,
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        assert.ok(!calls.has(t + side));
        calls.add(t + side);
        const pose: number[][] = [[Math.max(0, 1 - Math.abs(8 * t - 1)), 0, 0], [1 + t * t, 1, 1], [0, 0, 0, 1]];
        return reverse ? pose.reverse() : pose;
      },
    }, {
      ...request, limits: { ...request.limits, samples },
      allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [
        { feature: "animation", metric: "position-m", maximum: 0, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 0, coverage: "sampled" },
        { feature: "animation", metric: "scale", maximum: tolerance, coverage: "sampled" },
      ],
    });
    assert.equal(calls.size, samples);
    const samplers: AnimationSampler[] = doc.getRoot().listAnimations()[0]!.listSamplers();
    if (reverse) samplers.reverse();
    assert.equal(samplers[2]!.getInput()!.getCount(), 2);
    const keys = samplers[0]!.getInput()!.getArray()!;
    assert.equal(keys.length, 5);
    assert.equal(samplers[1]!.getInput()!.getCount(), 1 + 1 / (2 * Math.sqrt(tolerance)));
    const peak: number = Array.from(keys).indexOf(0.125);
    assert.ok(peak > 0);
    assert.equal(samplers[0]!.getOutput()!.getArray()![3 * peak], 1);
  });

  test.each(["012", "021", "102", "120", "201", "210"])("propagates a second hidden peak in order %s", async (order: string): Promise<void> => {
    // A parabolic scale needs halves. Its probes uncover the first peak at
    // 1/8, whose new probes uncover a second at 1/32. The finest union has
    // six intervals, four observations each plus the end and both limits.
    const channels: IAutoMovieExportSource.IChannel[] = [
      { ...root, interpolation: "sampled", times: [] },
      { ...root, source: [...root.source, "part", "part-1"], interpolation: "sampled", times: [] },
      { ...root, path: "scale", interpolation: "sampled", times: [] },
    ];
    for (const samples of [26, 27]) {
      const calls: Set<string> = new Set();
      const clip: IAutoMovieExportSource.IClip = {
        id: "move", duration: 1, channels: Array.from(order, (i: string) => channels[Number(i)]!),
        sample(t: number, side: "before" | "at" | "after"): number[][] {
          assert.ok(!calls.has(t + side));
          calls.add(t + side);
          const pose: number[][] = [
            [Math.max(0, 1 - Math.abs(8 * t - 1)), 0, 0],
            [Math.max(0, 1 - Math.abs(32 * t - 1)), 0, 0],
            [1 + t * t, 1, 1],
          ];
          return Array.from(order, (i: string) => pose[Number(i)]!);
        },
      };
      const options: IAutoMovieExportModel = {
        ...request, limits: { ...request.limits, samples },
        allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
        budgets: [
          { feature: "animation", metric: "position-m", maximum: 0, coverage: "sampled" },
          { feature: "animation", metric: "scale", maximum: 1 / 16, coverage: "sampled" },
        ],
      };
      if (samples === 26) {
        const plan: Awaited<ReturnType<typeof prepare>> = await prepare(clip, options);
        if (plan.success) plan.value.dispose();
        assert.ok(!plan.success && plan.errors[0]!.kind === "capacity");
      } else {
        const doc: Document = await read(clip, options);
        const samplers: AnimationSampler[] = doc.getRoot().listAnimations()[0]!.listSamplers();
        for (const [id, peak] of [1 / 8, 1 / 32].entries()) {
          const sampler: AnimationSampler = samplers[order.indexOf(String(id))]!;
          const key: number = Array.from(sampler.getInput()!.getArray()!).indexOf(peak);
          assert.ok(key > 0);
          assert.equal(sampler.getOutput()!.getArray()![3 * key], 1);
        }
        assert.equal(samplers[order.indexOf("2")]!.getInput()!.getCount(), 3);
      }
      assert.equal(calls.size, samples);
    }
  });

  test.each([
    ["LINEAR", 0.125, 0], ["sampled", 0.125, 0], ["sampled", 0.5, 1 / 64],
  ] as const)("recovers a peak on a %s sibling grid with a cut at %s", async (
    law: "LINEAR" | "sampled", cut: number, tolerance: number,
  ): Promise<void> => {
    // The peak is either a mandatory cut itself or a child observation
    // of the scale parabola on [0, 1/2], absent from the original track.
    const doc: Document = await read({
      id: "move", duration: 1,
      channels: [
        { ...root, interpolation: "sampled", times: [] },
        { ...root, path: "scale", interpolation: law, times: [0, cut, 1] },
      ],
      sample(t: number): number[][] {
        return [[Math.max(0, 1 - Math.abs(8 * t - 1)), 0, 0], [1 + (tolerance ? t * t : 0), 1, 1]];
      },
    }, {
      ...request, allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [
        { feature: "animation", metric: "position-m", maximum: 0, coverage: "sampled" },
        { feature: "animation", metric: "scale", maximum: tolerance, coverage: "sampled" },
      ],
    });
    const curve: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!;
    const peak: number = Array.from(curve.getInput()!.getArray()!).indexOf(0.125);
    assert.ok(peak > 0);
    assert.equal(curve.getOutput()!.getArray()![3 * peak], 1);
  });

  test("keeps a flat sampled track independent of a dense direct clock", async (): Promise<void> => {
    // Eight direct intervals already cover all three quarter probes.
    // Nine cuts, each with both limits except the two exterior sides.
    const times: number[] = Array.from({ length: 9 }, (_, i: number): number => i / 8);
    const doc: Document = await read({
      id: "move", duration: 1,
      channels: [
        { ...root, interpolation: "sampled", times: [] },
        { ...root, path: "scale", times },
      ],
      sample(t: number): number[][] { return [[0, 0, 0], [1 + t, 1, 1]]; },
    }, {
      ...request, limits: { ...request.limits, samples: 25 },
      allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 0, coverage: "sampled" }],
    });
    const curve: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!;
    assert.equal(curve.getInput()!.getCount(), 2);
  });

  test.each([0.3, 1 / 3])("keeps the observed turn at %s under heterogeneous channel orders", async (turn: number): Promise<void> => {
    // The real tent peaks at one. Rounding only the turn shifts the
    // peak by less than half a binary32 step times the steeper slope.
    const channels: IAutoMovieExportSource.IChannel[] = [
      { ...root, interpolation: "sampled", times: [] },
      { ...root, path: "scale", times: [0, turn, 1] },
      { ...root, path: "rotation", interpolation: "sampled", times: [] },
    ];
    for (const order of ["012", "021", "102", "120", "201", "210"]) {
      const clip: IAutoMovieExportSource.IClip = {
        id: "move", duration: 1, channels: Array.from(order, (i: string) => channels[Number(i)]!),
        sample(t: number): number[][] {
          const values: number[][] = [[t <= turn ? t / turn : (1 - t) / (1 - turn), 0, 0], [1, 1, 1], [0, 0, 0, 1]];
          return Array.from(order, (i: string) => values[Number(i)]!);
        },
      };
      // Seven boundary calls, three parent probes, six child probes
      // and the encoded turn. At 1/3, child probes repeat 1/4 and 1/2.
      const samples: number = turn === 1 / 3 ? 15 : 17;
      const options: IAutoMovieExportModel = {
        ...request,
        limits: { ...request.limits, samples },
        allow: [...request.allow, { feature: "animation", loss: "baked", source: null },
          { feature: "timing", loss: "approximated", source: null }],
        budgets: [
          { feature: "animation", metric: "position-m", maximum: 2 ** -26 / turn, coverage: "sampled" },
          { feature: "animation", metric: "angle-rad", maximum: 0, coverage: "sampled" },
          { feature: "timing", metric: "time-s", maximum: 2 ** -26, coverage: "sampled" },
        ],
      };
      const doc: Document = await read(clip, options);
      const curve: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[order.indexOf("0")]!;
      assert.equal(curve.getInput()!.getCount(), 3);
      assert.equal(curve.getInput()!.getArray()![1], Math.fround(turn));
      assert.equal(curve.getOutput()!.getArray()![3], 1);
      const short: Awaited<ReturnType<typeof prepare>> = await prepare(clip, {
        ...options, limits: { ...options.limits, samples: samples - 1 },
      });
      if (short.success) short.value.dispose();
      assert.ok(!short.success && short.errors[0]!.kind === "capacity");
      // At the encoded peak the player must return one. The source
      // has already begun descending. No extra key can change a knot, so the
      // twelfth evaluation cannot help and its limit ends the capture. The
      // loss was found with the eleventh.
      const exact: Awaited<ReturnType<typeof prepare>> = await prepare(clip, {
        ...options, limits: { ...options.limits, samples: 11 },
        budgets: options.budgets.map((budget) => budget.metric === "position-m" ? { ...budget, maximum: 0 } : budget),
      });
      if (exact.success) exact.value.dispose();
      assert.ok(!exact.success);
      assert.deepEqual(exact.errors.map((error: IAutoMovieExportError): string => error.kind), ["capacity", "loss"]);
      const expected: number = (Math.fround(turn) - turn) / (1 - turn);
      assert.ok(Math.abs(Number(exact.errors[1]!.value) - expected) <= Number.EPSILON);
    }
  });

  test("retains a solitary opaque loss when a parabola supplies both neighbours", async (): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1,
      channels: [
        { ...root, interpolation: "sampled", times: [] },
        { ...root, path: "scale", interpolation: "sampled", times: [0, 0.5, 1] },
      ],
      sample(t: number): number[][] { return [[t === 0.125 ? 0.5 : 0, 0, 0], [1 + t * t, 1, 1]]; },
    }, { ...request, allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 0.125, coverage: "sampled" },
        { feature: "animation", metric: "scale", maximum: 1 / 64, coverage: "sampled" }],
    });
    if (plan.success) plan.value.dispose();
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(told(plan), [["loss", 0.5]]);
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
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(told(plan), [["loss", 0.5]]);
    assert.equal(calls.size, 13);
  });

  test("tells a cancellation that reverses the shortest arc after binary32 encoding", async (): Promise<void> => {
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
    if (plan.success) plan.value.dispose();
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(told(plan), [["interval", 1]]);
  });
  test("a declared affine law alone cannot certify the evaluator between its keys", async (): Promise<void> => {
    const result: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [{ ...root, times: [0, 1] }],
      sample: (time: number): number[][] => [[time * time, 0, 0]],
    }, { ...request, budgets: [{ feature: "animation", metric: "position-m", maximum: 0, coverage: "continuous" }] });
    assert.ok(result.success, JSON.stringify(result));
    result.value.dispose();
    assert.deepEqual(told(result), [["loss", null]]);
    const evidence: IAutoMovieExportOutcome["evidence"][number] = result.value.report.outcomes.find(
      (item: IAutoMovieExportOutcome): boolean => item.feature === "animation")!.evidence[0]!;
    assert.ok(evidence.type === "measured" && evidence.bound === null);
    assert.deepEqual(evidence.witness.slice(0, 2), ["declared-curve", "LINEAR"]);
  });

  test.each([0, 1e-50] as const)("tells a rotation with an unresolved half-turn at dot %s", async (dot: number): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [{ ...root, path: "rotation", times: [0, 1] }],
      sample: (t: number): number[][] => [t ? [1, 0, 0, dot] : [0, 0, 0, 1]],
    }, { ...request, allow: [...request.allow, { feature: "animation", loss: "approximated", source: null }] });
    if (plan.success) plan.value.dispose();
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(told(plan), [["interval", 1]]);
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
    const unproved: Awaited<ReturnType<typeof prepare>> = await prepare(binding, {
      ...options,
      budgets: [{ ...options.budgets[0]!, coverage: "continuous" }],
    });
    if (unproved.success) unproved.value.dispose();
    assert.ok(unproved.success, JSON.stringify(unproved));
    assert.deepEqual(told(unproved), [["loss", null]]);
  });

  test("tells invalid targets and keys, and writes the channels and keys that remain", async (): Promise<void> => {
    const still: string = '["move","model","model-1","translation"]';
    const cases: [readonly IAutoMovieExportSource.IChannel[], number[] | null, [string, string | number | null][]][] = [
      [[root, root], [0, 0.25, 1], [["binding", still]]],
      [[{ ...root, times: [0, 0.5, 0.5] }], [0, 0.5, 1], [["interval", 0.5]]],
      [[{ ...root, times: [0.5, 0.5 + Number.EPSILON] }], [0, 0.5, 1], [["interval", 0.5 + Number.EPSILON]]],
      // The request requires an animation, and no channel of it is left.
      [[{ ...root, source: ["model", "absent"] }], null,
        [["binding", '["move","model","absent","translation"]'], ["loss", "animation"]]],
      // Sampled in place of a cubic, without a budget or a grant to bake it.
      [[{ ...root, interpolation: "CUBICSPLINE" }], [0, 0.25, 1],
        [["binding", still], ["loss", "position-m"], ["loss", "animation"]]],
    ];
    for (const [channels, keys, findings] of cases) {
      const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
        id: "move", duration: 1, channels, sample: (): number[][] => channels.map((): number[] => [0, 0, 0]),
      });
      assert.deepEqual(told(plan), findings);
      const animations: Animation[] = (await written(plan)).getRoot().listAnimations();
      assert.equal(animations.length, keys ? 1 : 0);
      if (!keys) continue;
      const samplers: AnimationSampler[] = animations[0]!.listSamplers();
      assert.equal(samplers.length, 1);
      assert.equal(samplers[0]!.getInterpolation(), "LINEAR");
      assert.deepEqual(samplers[0]!.getInput()!.getArray(), Float32Array.from(keys));
    }
  });

  test("keeps mixed findings ordered across channels and writes the two that have a place", async (): Promise<void> => {
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      id: "move", duration: 1, channels: [
        { ...root, times: [0.5, 0.5 + Number.EPSILON] },
        { ...root, path: "rotation", interpolation: "sampled" },
        { ...root, source: ["model", "missing"] },
      ],
      sample: (): number[][] => [[0, 0, 0], [0, 0, 0, 1], [0, 0, 0]],
    });
    assert.deepEqual(told(plan), [
      ["binding", '["move","model","missing","translation"]'],
      ["loss", "angle-rad"],
      ["interval", 0.5 + Number.EPSILON],
      ["loss", "animation"],
    ]);
    const paths: (string | null)[] = (await written(plan)).getRoot().listAnimations()[0]!.listChannels()
      .map((channel: AnimationChannel): string | null => channel.getTargetPath());
    assert.deepEqual(paths, ["translation", "rotation"]);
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

  test("writes a cubic rotation with its rates and samples one without them", async (): Promise<void> => {
    const half: number = Math.SQRT1_2;
    const turn: IAutoMovieExportSource.IChannel = {
      ...root, path: "rotation", interpolation: "CUBICSPLINE", times: [0, 1],
    };
    const binding: IAutoMovieExportSource.IClip = {
      id: "move", duration: 1,
      channels: [{ ...turn, derivative: (): number[] => [0, 0, 0, 0] }],
      sample(t: number): number[][] {
        const u: number = t * t * (3 - 2 * t);
        const [z, w]: number[] = [half * u, 1 + (half - 1) * u];
        const length: number = Math.hypot(z!, w!);
        // A cubic track keeps its keys exactly, so its source states them in binary32.
        return [[0, 0, Math.fround(z! / length), Math.fround(w! / length)]];
      },
    };
    const sampler: AnimationSampler = (await read(binding)).getRoot().listAnimations()[0]!.listSamplers()[0]!;
    assert.equal(sampler.getInterpolation(), "CUBICSPLINE");
    const data: TypedArray = sampler.getOutput()!.getArray()!;
    assert.deepEqual(Array.from(data), [
      ...[0, 0, 0, 0], ...[0, 0, 0, 1], ...[0, 0, 0, 0],
      ...[0, 0, 0, 0], ...[0, 0, Math.fround(half), Math.fround(half)], ...[0, 0, 0, 0],
    ]);
    const bare: Awaited<ReturnType<typeof prepare>> = await prepare({ ...binding, channels: [turn] },
      { ...request, limits: { ...request.limits, samples: 1024 } });
    assert.deepEqual(told(bare), [
      ["binding", '["move","model","model-1","rotation"]'], ["loss", "angle-rad"], ["loss", "animation"],
    ]);
    const sampled: AnimationSampler = (await written(bare)).getRoot().listAnimations()[0]!.listSamplers()[0]!;
    assert.equal(sampled.getInterpolation(), "LINEAR");
    // The halfway turn of the symmetric curve is an eighth of a full one.
    const middle: number = Array.from(sampled.getInput()!.getArray()!).indexOf(0.5);
    assert.ok(middle > 0);
    const [, , z, w]: number[] = Array.from(sampled.getOutput()!.getArray()!.slice(4 * middle, 4 * middle + 4));
    assert.ok(Math.abs(2 * Math.atan2(z!, w!) - Math.PI / 4) <= 2 ** -22);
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
    assert.ok(result.success, JSON.stringify(result));
    result.value.dispose();
    assert.deepEqual(told(result), [["loss", null]]);
    const item: IAutoMovieExportOutcome = result.value.report.outcomes.find((row: IAutoMovieExportOutcome): boolean => row.feature === "animation")!;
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
    const unproved: Awaited<ReturnType<typeof prepare>> = await prepare(binding, options, model);
    if (unproved.success) unproved.value.dispose();
    assert.ok(unproved.success, JSON.stringify(unproved));
    assert.deepEqual(told(unproved), [["loss", null], ["loss", null], ["loss", null], ["loss", null]]);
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

  test.each(["LINEAR", "CUBICSPLINE", "sampled"] as const)("tells a jump that a %s channel cannot hold", async (interpolation: "LINEAR" | "CUBICSPLINE" | "sampled"): Promise<void> => {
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
      // Refinement halves the interval at the jump until its ends are one
      // binary32 instant, at most 25 times with four reads each.
      limits: { ...request.limits, samples: 256 },
      allow: [...request.allow, { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", coverage: "sampled", maximum: 0.125 }],
    });
    if (plan.success) plan.value.dispose();
    assert.ok(plan.success, JSON.stringify(plan));
    assert.deepEqual(told(plan)[0], ["interval", 1]);
    if (interpolation !== "sampled") assert.equal(told(plan).length, 1);
    assert.ok(calls.includes("1before"));
  });

  test("retains the terminal step and tells a fractional-frame shift or a left-owned jump", async (): Promise<void> => {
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
    const frame: number = 3 * 1001 / 24000;
    const shifted: Awaited<ReturnType<typeof prepare>> = await prepare(step(frame, false));
    // The request grants no approximated timing.
    assert.deepEqual(told(shifted), [["interval", frame], ["loss", "timing"]]);
    const moved: AnimationSampler = (await written(shifted)).getRoot().listAnimations()[0]!.listSamplers()[0]!;
    assert.deepEqual(moved.getInput()!.getArray(), Float32Array.of(0, frame, 1));
    assert.deepEqual(moved.getOutput()!.getArray(), Float32Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0));
    const left: Awaited<ReturnType<typeof prepare>> = await prepare(step(0.5, true));
    if (left.success) left.value.dispose();
    assert.ok(left.success, JSON.stringify(left));
    assert.deepEqual(told(left), [["interval", 0.5]]);
  });

  test("accepts antipodal STEP limits but tells a changed orientation", async (): Promise<void> => {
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
    const changed: Awaited<ReturnType<typeof prepare>> = await prepare({
      ...binding,
      sample(_time: number, side: "before" | "at" | "after"): number[][] {
        return [side === "before" ? [-1, -2, -3, -3] : [1, 2, 3, 4]];
      },
    }, options);
    if (changed.success) changed.value.dispose();
    assert.ok(changed.success, JSON.stringify(changed));
    assert.deepEqual(told(changed), [["interval", 0.25]]);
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

type Triple = [number, number, number];

function place(x: number, y: number, z: number, rotation: IAutoMovieTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 }): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation, scale: { x: 1, y: 1, z: 1 } };
}

function pitch(angle: number): number[] {
  return [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)];
}

/** Rotate by a unit quaternion as v + 2w(q × v) + 2q × (q × v). */
function rotate(q: ArrayLike<number>, v: Triple): Triple {
  const [x, y, z, w] = [q[0]!, q[1]!, q[2]!, q[3]!];
  const a: Triple = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [
    v[0] + w * a[0] + y * a[2] - z * a[1],
    v[1] + w * a[1] + z * a[0] - x * a[2],
    v[2] + w * a[2] + x * a[1] - y * a[0],
  ];
}

function add(a: Triple, b: Triple): Triple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function transformPoint(m: mat4, p: Triple): Triple {
  return [0, 1, 2].map((i: number): number => m[i]! * p[0] + m[4 + i]! * p[1] + m[8 + i]! * p[2] + m[12 + i]!) as Triple;
}

function near(actual: ArrayLike<number>, expected: ArrayLike<number>, tolerance: number, label: string): void {
  for (let i: number = 0; i < expected.length; ++i)
    assert.ok(Math.abs(actual[i]! - expected[i]!) <= tolerance, `${label}[${i}]: ${actual[i]} vs ${expected[i]}`);
}

/**
 * Rotation angle between two orientations from the nearer quaternion chord,
 * 4 asin(|a ∓ b| / 2). Unlike acos of the dot product, it stays accurate for
 * small angles and nearly unit slerp results.
 */
function between(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let minus: number = 0;
  let plus: number = 0;
  for (let i: number = 0; i < 4; ++i) {
    minus += (a[i]! - b[i]!) ** 2;
    plus += (a[i]! + b[i]!) ** 2;
  }
  return 4 * Math.asin(Math.min(1, Math.sqrt(Math.min(minus, plus)) / 2));
}

/** Linear chord error at t inside its key interval for curvature bound M: M(t-a)(b-t)/2. */
function chord(keys: ArrayLike<number>, t: number, curvature: number): number {
  let i: number = 1;
  while (i + 1 < keys.length && keys[i]! < t) ++i;
  const a: number = keys[i - 1]!;
  const b: number = keys[i]!;
  return t <= a || t >= b ? 0 : curvature * (t - a) * (b - t) / 2;
}

function piecewise(times: readonly number[], values: readonly number[]): (t: number) => number {
  return (t: number): number => {
    let i: number = 0;
    while (i + 2 < times.length && times[i + 1]! <= t) ++i;
    return values[i]! + (t - times[i]!) / (times[i + 1]! - times[i]!) * (values[i + 1]! - values[i]!);
  };
}

function lease(
  model: IAutoMovieModel,
  clip: IAutoMovieExportSource.IClip,
  scenes: IAutoMovieExportSource.IGeneration["scenes"] = [],
): IAutoMovieExportSource {
  return { acquire: (request: IAutoMovieExportRequest): IAutoMovieExportSource.IGeneration => ({
    revision: request.revision, basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
    models: [model], clips: [clip], scenes, production: null, resources: [], outcomes: [],
    release(): void {},
  }) };
}

async function plan(request: IAutoMovieExportRequest, source: IAutoMovieExportSource): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({ request, source });
  assert.ok(admitted.success, JSON.stringify(admitted));
  return admitted.value.prepare();
}

/** Write, validate and reopen the delivery with glTF Transform from its own file set. */
async function reimport(
  request: IAutoMovieExportRequest,
  source: IAutoMovieExportSource,
): Promise<{ doc: Document; report: IAutoMovieExportReport }> {
  const prepared: Awaited<ReturnType<typeof plan>> = await plan(request, source);
  assert.ok(prepared.success, JSON.stringify(prepared.success ? null : prepared.errors));
  assert.deepEqual(told(prepared), []);
  const report: IAutoMovieExportReport = prepared.value.report;
  const delivery: ReturnType<typeof prepared.value.write> = prepared.value.write();
  assert.ok(delivery.success);
  const files: readonly IAutoMovieExportFile[] = delivery.value.files;
  await checkGltfFiles(files);
  const io: WebIO = new WebIO();
  const doc: Document = request.target.format === "glb" ? await io.readBinary(files[0]!.bytes) : await io.readJSON({
    json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
    resources: Object.fromEntries(files.slice(1).map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] =>
      [file.name, new Uint8Array(file.bytes)])),
  });
  return { doc, report };
}

/** Pose every animated node from its reimported channel at one local second. */
function pose(animation: Animation, seconds: number): void {
  for (const channel of animation.listChannels()) {
    const value: number[] = sampleGltfChannel(channel, seconds);
    const node: Node = channel.getTargetNode()!;
    const path: string | null = channel.getTargetPath();
    if (path === "translation") node.setTranslation(value as vec3);
    else if (path === "rotation") node.setRotation(value as vec4);
    else if (path === "scale") node.setScale(value as vec3);
    else node.setWeights(value);
  }
}

function track(animation: Animation, node: Node, path: string): AnimationChannel {
  const found: AnimationChannel | undefined = animation.listChannels().find((channel: AnimationChannel): boolean =>
    channel.getTargetNode() === node && channel.getTargetPath() === path);
  assert.ok(found, `missing ${path} channel`);
  return found;
}

function destination(doc: Document, report: IAutoMovieExportReport, source: readonly string[]): Node {
  const outcome: IAutoMovieExportOutcome | undefined = report.outcomes.find((item: IAutoMovieExportOutcome): boolean =>
    item.feature === "hierarchy" && JSON.stringify(item.source) === JSON.stringify(source));
  const pointer: string | undefined = outcome?.destination?.pointer;
  assert.ok(pointer !== undefined && pointer.startsWith("/nodes/"), JSON.stringify(source));
  return doc.getRoot().listNodes()[Number(pointer.slice("/nodes/".length))]!;
}

/** Every animation outcome is a sampled measurement inside its budget, never a proven bound. */
function checkMeasured(report: IAutoMovieExportReport, budgets: readonly IAutoMovieExportOptions.IBudget[], count: number): void {
  const animated: IAutoMovieExportOutcome[] = report.outcomes.filter((item: IAutoMovieExportOutcome): boolean => item.feature === "animation");
  assert.equal(animated.length, count);
  for (const outcome of animated) {
    const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
    assert.ok(evidence.type === "measured" && evidence.bound === null, JSON.stringify(outcome));
    const budget: IAutoMovieExportOptions.IBudget | undefined = budgets.find(
      (item: IAutoMovieExportOptions.IBudget): boolean => item.metric === evidence.metric);
    assert.ok(budget && evidence.maximum >= 0 && evidence.maximum <= budget.maximum,
      JSON.stringify(outcome));
  }
}

describe("reimported performance tracks", (): void => {
  const bones: [string, string | null, Triple][] = [
    ["hips", null, [0, 1, 0]],
    ["leftUpperLeg", "hips", [0.125, -0.0625, 0]],
    ["leftLowerLeg", "leftUpperLeg", [0, -0.4375, 0]],
    ["rightUpperLeg", "hips", [-0.125, -0.0625, 0]],
    ["rightLowerLeg", "rightUpperLeg", [0, -0.4375, 0]],
  ];
  // The root follows one cubic, so its Hermite keys are exact anywhere.
  // Dyadic keys keep its times, values and rates exact in float32.
  const hips: (t: number) => Triple = (t: number): Triple => [1.5 * t, 1 + (t * t * t - 3 * t * t + 2 * t) / 64, 0];
  const thigh: (t: number) => number = piecewise([0, 0.5, 0.875, 2], [-0.4, 0.3, 0.35, -0.2]);
  const knee: (t: number) => number = piecewise([0, 0.75, 1.25, 2], [0.1, 0.6, 0.05, 0.3]);
  const swing: (t: number) => number = (t: number): number => 0.4 * Math.sin(Math.PI * t);
  const shoe: Triple = [0, -0.4375, 0.0625];

  function walker(reads: string[]): { model: IAutoMovieModel; clip: IAutoMovieExportSource.IClip } {
    const model: IAutoMovieModel = createExportModel();
    model.rig = createSkinRig(bones.map(([bone, parent, [x, y, z]]) => [bone, parent, x, y, z]));
    model.parts.push({
      id: "shoe", name: null, attachedBone: "leftLowerLeg", material: "mat-1", transform: place(...shoe),
      geometry: { type: "primitive", shape: { type: "box", width: 0.125, height: 0.0625, depth: 0.25 } },
    });
    const joint: (bone: string) => string[] = (bone: string): string[] => ["model", model.id, "joint", bone];
    return { model, clip: {
      id: "walk", duration: 2,
      channels: [
        {
          source: joint("hips"), path: "translation", interpolation: "CUBICSPLINE", times: [0, 0.25, 1.125, 2],
          derivative(t: number, side: "before" | "after"): number[] {
            reads.push(`d${t}${side}`);
            return [1.5, (3 * t * t - 6 * t + 2) / 64, 0];
          },
        },
        { source: joint("leftUpperLeg"), path: "rotation", interpolation: "LINEAR", times: [0, 0.5, 0.875, 2] },
        { source: joint("leftLowerLeg"), path: "rotation", interpolation: "LINEAR", times: [0, 0.75, 1.25, 2] },
        { source: joint("rightUpperLeg"), path: "rotation", interpolation: "sampled", times: [] },
      ],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        reads.push(`${t}${side}`);
        return [hips(t), pitch(thigh(t)), pitch(knee(t)), pitch(swing(t))];
      },
    } };
  }

  function walk(format: "glb" | "gltf", samples: number): IAutoMovieExportModel {
    return {
      type: "model", model: "model-1", revision: "walk",
      evaluation: { type: "clips", clips: [{ id: "walk", name: "stride", start: 0, end: 2 }] },
      target: { format, recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
      required: ["animation"],
      allow: [{ feature: "geometry", loss: "approximated", source: null },
        { feature: "animation", loss: "approximated", source: null },
        { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 1e-6, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 1 / 256, coverage: "sampled" }],
      limits: { outputBytes: 200000, captureBytes: 1024, samples },
    };
  }

  test.each(["glb", "gltf"] as const)("plays a walking root, limbs and attached shoe in parent frames between keys from %s", async (format: "glb" | "gltf"): Promise<void> => {
    const reads: string[] = [];
    const { model, clip } = walker(reads);
    const request: IAutoMovieExportModel = walk(format, 512);
    const { doc, report } = await reimport(request, lease(model, clip));
    const used: number = reads.length;
    assert.equal(new Set(reads).size, used);
    const animation: Animation = doc.getRoot().listAnimations()[0]!;
    assert.equal(animation.getName(), "stride");
    assert.equal(animation.listChannels().length, 4);
    const [root, leftThigh, leftShin, rightThigh]: Node[] = bones.map(([bone]: [string, unknown, unknown]): Node =>
      destination(doc, report, ["model", model.id, "joint", bone]));
    const [foot]: Node[] = leftShin!.listChildren();
    assert.ok(foot && foot.getMesh());

    // Clock: authored nonuniform keys stay exact, and the bake spans the clip.
    const cubic: AnimationChannel = track(animation, root!, "translation");
    assert.equal(cubic.getSampler()!.getInterpolation(), "CUBICSPLINE");
    assert.deepEqual(cubic.getSampler()!.getInput()!.getArray(), Float32Array.of(0, 0.25, 1.125, 2));
    assert.deepEqual(track(animation, leftThigh!, "rotation").getSampler()!.getInput()!.getArray(), Float32Array.of(0, 0.5, 0.875, 2));
    assert.deepEqual(track(animation, leftShin!, "rotation").getSampler()!.getInput()!.getArray(), Float32Array.of(0, 0.75, 1.25, 2));
    const baked: AnimationChannel = track(animation, rightThigh!, "rotation");
    const keys: TypedArray = baked.getSampler()!.getInput()!.getArray()!;
    assert.equal(baked.getSampler()!.getInterpolation(), "LINEAR");
    assert.ok(keys[0] === 0 && keys.at(-1) === 2 && keys.length > 4);
    for (let i: number = 1; i < keys.length; ++i) assert.ok(keys[i]! > keys[i - 1]!);

    // Seek backwards through key times, step sides and independent interior
    // instants. Each joint rotates about X, so the shoe composes
    // hips + upper rest + R(thigh)(lower rest + R(knee) shoe offset).
    const instants: number[] = [2, 1.875, 1.7, 1.25, 1.125, 1, 0.8, 0.6, 0.3, 0.1, 0];
    const forward: number[][] = [];
    for (const t of [...instants].reverse()) {
      pose(animation, t);
      forward.push([...foot!.getWorldTranslation()]);
    }
    for (const [index, t] of instants.entries()) {
      pose(animation, t);
      const center: Triple = hips(t);
      near(root!.getWorldTranslation(), center, 1e-6, `hips@${t}`);
      const expected: Triple = add(add(center, bones[1]![2]), rotate(pitch(thigh(t)), add(bones[2]![2], rotate(pitch(knee(t)), shoe))));
      const world: vec3 = foot!.getWorldTranslation();
      near(world, expected, 4e-6, `shoe@${t}`);
      // Root displacement reaches the attached shoe exactly once.
      assert.ok(Math.abs(world[0] - (1.5 * t + 0.125)) <= 1e-6);
      assert.deepEqual([...world], forward[instants.length - 1 - index]);
    }

    // Between baked keys the chord error of an X-axis slerp is the angle's
    // linear interpolation error, |θ''| s(1-s)h²/2 with |θ''| <= 0.4π².
    for (let i: number = 1; i < keys.length; ++i) {
      const h: number = keys[i]! - keys[i - 1]!;
      for (const s of [0.25, 0.5, 0.75]) {
        const t: number = keys[i - 1]! + s * h;
        const q: number[] = sampleGltfChannel(baked, t);
        const angle: number = 2 * Math.atan2(q[0]!, q[3]!);
        assert.ok(Math.abs(angle - swing(t)) <= 0.4 * Math.PI ** 2 * s * (1 - s) * h * h / 2 + 1e-6, `swing@${t}`);
      }
    }
    checkMeasured(report, request.budgets, 4);

    // The same bake one sample short of the evaluations it needed is refused.
    reads.length = 0;
    const short: Awaited<ReturnType<typeof plan>> = await plan(walk(format, used - 1), lease(model, clip));
    if (short.success) short.value.dispose();
    assert.ok(!short.success);
    assert.equal(short.errors[0]!.kind, "capacity");
    assert.ok(reads.length <= used - 1);
  });

  const lid: (t: number) => number = piecewise([0, 0.5, 1.5], [0, 0, -1.75]);
  const bulge: (t: number) => number = piecewise([0, 0.5, 1.5], [0, 0.5, 1]);
  const latch: (t: number, side: "before" | "at" | "after") => number = (t: number, side: "before" | "at" | "after"): number =>
    t < 0.25 || (t === 0.25 && side === "before") ? 0.1875 : 0.25;
  const hinge: Triple = [0, 0.3125, -0.125];
  const tip: Triple = [0, 0, 0.375];
  const yaw: IAutoMovieTransform["rotation"] = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const lidPath: string[] = ["scene", "room", "placement", "chest", "part", "lid"];
  const latchPath: string[] = ["scene", "room", "placement", "chest", "part", "latch"];

  function chest(): IAutoMovieModel {
    const model: IAutoMovieModel = createExportModel();
    model.parts.push({
      id: "lid", name: null, attachedBone: null, material: "mat-1", transform: place(...hinge),
      geometry: { type: "mesh", mesh: {
        indices: [0, 1, 2], positions: [-0.25, 0, 0, 0.25, 0, 0, ...tip], normals: null, skin: null, uvs: null,
        targets: [{ name: "bulge", positions: [0, 0.0625, 0], indices: [2], normals: null }],
      } },
    }, {
      id: "latch", name: null, attachedBone: null, material: "mat-1", transform: place(0, 0.1875, 0.125),
      geometry: { type: "primitive", shape: { type: "box", width: 0.0625, height: 0.0625, depth: 0.0625 } },
    });
    return model;
  }

  function opening(calls: number[], weights: readonly string[] = lidPath): IAutoMovieExportSource.IClip {
    return {
      id: "open", duration: 1.5,
      channels: [
        { source: lidPath, path: "rotation", interpolation: "LINEAR", times: [0, 0.5, 1.5] },
        { source: weights, path: "weights", interpolation: "LINEAR", times: [0, 0.5, 1.5] },
        { source: latchPath, path: "translation", interpolation: "STEP", times: [0, 0.25, 1.5] },
      ],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        calls.push(t);
        return [pitch(lid(t)), [bulge(t)], [0, latch(t, side), 0.125]];
      },
    };
  }

  function open(format: "glb" | "gltf"): IAutoMovieExportRequest {
    return {
      type: "selection", scene: "room", placements: [{ id: "chest", parts: null }], revision: "open",
      evaluation: { type: "clips", clips: [{ id: "open", name: "open", start: 0.125, end: 1.5 }] },
      target: { format, recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
      required: ["animation"],
      allow: [{ feature: "geometry", loss: "approximated", source: null },
        { feature: "animation", loss: "approximated", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 1e-6, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 1e-6, coverage: "sampled" },
        { feature: "animation", metric: "weight", maximum: 1e-6, coverage: "sampled" }],
      limits: { outputBytes: 100000, captureBytes: 1024, samples: 64 },
    };
  }

  const room: IAutoMovieExportSource.IGeneration["scenes"] = [{ id: "room", name: null, cameras: [], lights: [], nodes: [
    { id: "chest", model: "model-1", pose: null, motion: null, transform: place(10, 0, 0, yaw) },
  ] }];

  test.each(["glb", "gltf"] as const)("plays an offset opening prop's hinge, morph and latch step inside its placement from %s", async (format: "glb" | "gltf"): Promise<void> => {
    const calls: number[] = [];
    const request: IAutoMovieExportRequest = open(format);
    const { doc, report } = await reimport(request, lease(chest(), opening(calls), room));
    assert.ok(calls.every((t: number): boolean => t >= 0.125 && t <= 1.5));
    const animation: Animation = doc.getRoot().listAnimations()[0]!;
    assert.equal(animation.getName(), "open");
    const channels: AnimationChannel[] = animation.listChannels();
    assert.deepEqual(channels.map((channel: AnimationChannel): string | null => channel.getTargetPath()), ["rotation", "weights", "translation"]);
    const [hingeTrack, morphTrack, latchTrack] = channels as [AnimationChannel, AnimationChannel, AnimationChannel];
    const lidNode: Node = hingeTrack.getTargetNode()!;
    const latchNode: Node = latchTrack.getTargetNode()!;
    assert.equal(morphTrack.getTargetNode(), lidNode);
    assert.notEqual(lidNode.getParentNode(), null);
    assert.equal(lidNode.getParentNode(), latchNode.getParentNode());

    // Clock: source seconds lose the 0.125 s span start exactly once.
    assert.deepEqual(hingeTrack.getSampler()!.getInput()!.getArray(), Float32Array.of(0, 0.375, 1.375));
    assert.deepEqual(morphTrack.getSampler()!.getInput()!.getArray(), Float32Array.of(0, 0.375, 1.375));
    assert.deepEqual(morphTrack.getSampler()!.getOutput()!.getArray(), Float32Array.of(0.125, 0.5, 1));
    assert.equal(latchTrack.getSampler()!.getInterpolation(), "STEP");
    assert.deepEqual([...latchTrack.getSampler()!.getInput()!.getArray()!.slice(0, 2)], [0, 0.125]);

    // The placement yaws +X onto -Z: world = (10,0,0) + R(yaw) local.
    const world: (local: Triple) => Triple = (local: Triple): Triple => add([10, 0, 0], rotate([yaw.x, yaw.y, yaw.z, yaw.w], local));
    const step: number = 0.125 - 2 ** -20;
    for (const [local, side] of [[1.375, "at"], [1, "at"], [0.6, "at"], [0.375, "at"], [0.2, "at"], [0.125, "at"],
      [step, "before"], [0.05, "at"], [0, "at"]] as const) {
      pose(animation, local);
      const t: number = local + 0.125;
      const weight: number = lidNode.getWeights()[0]!;
      assert.ok(Math.abs(weight - bulge(t)) <= 1e-6, `bulge@${t}`);
      // A glTF morph adds the weighted delta in the mesh's local frame.
      const deformed: Triple = [tip[0], tip[1] + weight * 0.0625, tip[2]];
      const expected: Triple = world(add(hinge, rotate(pitch(lid(t)), [tip[0], tip[1] + bulge(t) * 0.0625, tip[2]])));
      near(transformPoint(lidNode.getWorldMatrix(), deformed), expected, 2e-6, `lid tip@${t}`);
      near(latchNode.getWorldTranslation(), world([0, latch(t, side), 0.125]), 1e-6, `latch@${t}`);
    }
    checkMeasured(report, request.budgets, 3);
  });

  // A car turns at a constant rate through 179.1 degrees in one LINEAR
  // interval while its front wheel rolls in the body frame. Heading θ = ωt
  // and forward speed v = Rω give the course R(1 - cos θ, 0, sin θ).
  const omega: number = 0.995 * Math.PI / 2;
  const speed: number = 4 * omega;
  const tire: number = 0.3125;
  const hub: Triple = [0.75, tire, 1.25];
  const course: (t: number) => Triple = (t: number): Triple => [4 * (1 - Math.cos(omega * t)), 0, 4 * Math.sin(omega * t)];
  const heading: (angle: number) => number[] = (angle: number): number[] => [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)];
  const spin: (t: number) => number = (t: number): number => speed * t / tire;
  // Keys every 1/16 s keep each wheel interval at 1.25 rad, below a half-turn.
  const rolls: number[] = Array.from({ length: 33 }, (_: unknown, i: number): number => i / 16);

  test.each(["glb", "gltf"] as const)("plays a vehicle's near half-turn and rolling wheel in its body frame from %s", async (format: "glb" | "gltf"): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    model.parts.push({
      id: "wheel", name: null, attachedBone: null, material: "mat-1", transform: place(...hub),
      geometry: { type: "primitive", shape: { type: "box", width: 0.125, height: 2 * tire, depth: 2 * tire } },
    });
    const car: string[] = ["scene", "lot", "placement", "car"];
    const clip: IAutoMovieExportSource.IClip = {
      id: "uturn", duration: 2,
      channels: [
        { source: car, path: "translation", interpolation: "sampled", times: [] },
        { source: car, path: "rotation", interpolation: "LINEAR", times: [0, 2] },
        { source: [...car, "part", "wheel"], path: "rotation", interpolation: "LINEAR", times: rolls },
      ],
      sample: (t: number): number[][] => [course(t), heading(omega * t), pitch(spin(t))],
    };
    const request: IAutoMovieExportRequest = {
      type: "selection", scene: "lot", placements: [{ id: "car", parts: null }], revision: "uturn",
      evaluation: { type: "clips", clips: [{ id: "uturn", name: "uturn", start: 0, end: 2 }] },
      target: { format, recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
      required: ["animation"],
      allow: [{ feature: "geometry", loss: "approximated", source: null },
        { feature: "animation", loss: "approximated", source: null },
        { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 1 / 256, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 1e-6, coverage: "sampled" }],
      limits: { outputBytes: 200000, captureBytes: 1024, samples: 2048 },
    };
    const { doc, report } = await reimport(request, lease(model, clip, [{ id: "lot", name: null, cameras: [], lights: [], nodes: [
      { id: "car", model: model.id, pose: null, motion: null, transform: place(0, 0, 0) },
    ] }]));
    const animation: Animation = doc.getRoot().listAnimations()[0]!;
    assert.equal(animation.listChannels().length, 3);
    const body: Node = destination(doc, report, car);
    const drive: AnimationChannel = track(animation, body, "translation");
    const turn: AnimationChannel = track(animation, body, "rotation");
    const roll: AnimationChannel = animation.listChannels().find((channel: AnimationChannel): boolean =>
      channel.getTargetNode() !== body)!;
    const wheel: Node = roll.getTargetNode()!;
    assert.equal(wheel.getParentNode(), body);
    assert.deepEqual(turn.getSampler()!.getInput()!.getArray(), Float32Array.of(0, 2));
    assert.deepEqual(roll.getSampler()!.getInput()!.getArray(), Float32Array.from(rolls));
    const keys: TypedArray = drive.getSampler()!.getInput()!.getArray()!;
    assert.ok(keys[0] === 0 && keys.at(-1) === 2);

    for (const t of [2, 1.9, 1.5, 1.03, 1, 0.77, 0.5, 0.2, 0.01, 0]) {
      pose(animation, t);
      // One slerp across 179.1 degrees must follow the constant-rate heading.
      const q: vec4 = body.getRotation();
      assert.ok(Math.abs(2 * Math.atan2(q[1], q[3]) - omega * t) <= 2e-6, `heading@${t}`);
      assert.ok(between(wheel.getRotation(), pitch(spin(t))) <= 1e-6, `wheel@${t}`);
      // The baked course is a chord of a circle with curvature v·ω.
      near(wheel.getWorldTranslation(), add(course(t), rotate(heading(omega * t), hub)),
        chord(keys, t, speed * omega) + 1e-5, `hub@${t}`);
    }
    checkMeasured(report, request.budgets, 3);
  });

  // A ball held at the arm's grip is released at 0.5 s and falls freely.
  // While released, its arm-local channel must cancel the arm's own swing.
  const shoulder: Triple = [-0.25, 1.375, 0];
  const grip: Triple = [0, -0.5, 0];
  const raise: (t: number) => number = (t: number): number => -0.6 + 1.2 * t;
  const yawless: (angle: number) => number[] = (angle: number): number[] => [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
  // At release the grip moves at 1.2 ẑ × (0, -0.5, 0) = (0.6, 0, 0) m/s.
  const ball: (t: number) => Triple = (t: number): Triple => t < 0.5
    ? add(shoulder, rotate(yawless(raise(t)), grip))
    : add(add(shoulder, grip), [0.6 * (t - 0.5), -4.905 * (t - 0.5) ** 2, 0]);
  const carried: (t: number) => Triple = (t: number): Triple => {
    const world: Triple = ball(t);
    return rotate(yawless(-raise(t)), [world[0] - shoulder[0], world[1] - shoulder[1], world[2] - shoulder[2]]);
  };

  test.each(["glb", "gltf"] as const)("keeps a released object on its world path through the swinging parent from %s", async (format: "glb" | "gltf"): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    model.rig = createSkinRig([["hips", null, 0, 1], ["rightUpperArm", "hips", -0.25, 0.375]]);
    model.parts.push({
      id: "ball", name: null, attachedBone: "rightUpperArm", material: "mat-1", transform: place(...grip),
      geometry: { type: "primitive", shape: { type: "box", width: 0.125, height: 0.125, depth: 0.125 } },
    });
    const clip: IAutoMovieExportSource.IClip = {
      id: "toss", duration: 1,
      channels: [
        { source: ["model", model.id, "joint", "rightUpperArm"], path: "rotation", interpolation: "LINEAR", times: [0, 1] },
        { source: ["model", model.id, "part", "ball"], path: "translation", interpolation: "sampled", times: [0.5] },
        // After release the frozen world orientation is the inverse swing.
        { source: ["model", model.id, "part", "ball"], path: "rotation", interpolation: "LINEAR", times: [0, 0.5, 1] },
      ],
      sample: (t: number): number[][] => [yawless(raise(t)), carried(t), yawless(t < 0.5 ? 0 : -raise(t))],
    };
    const request: IAutoMovieExportModel = {
      type: "model", model: model.id, revision: "toss",
      evaluation: { type: "clips", clips: [{ id: "toss", name: "toss", start: 0, end: 1 }] },
      target: { format, recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
      required: ["animation"],
      allow: [{ feature: "geometry", loss: "approximated", source: null },
        { feature: "animation", loss: "approximated", source: null },
        { feature: "animation", loss: "baked", source: null }],
      budgets: [{ feature: "animation", metric: "position-m", maximum: 1 / 1024, coverage: "sampled" },
        { feature: "animation", metric: "angle-rad", maximum: 1e-6, coverage: "sampled" }],
      limits: { outputBytes: 200000, captureBytes: 1024, samples: 1024 },
    };
    const { doc, report } = await reimport(request, lease(model, clip));
    const animation: Animation = doc.getRoot().listAnimations()[0]!;
    const arm: Node = destination(doc, report, ["model", model.id, "joint", "rightUpperArm"]);
    const [held]: Node[] = arm.listChildren();
    const path: AnimationChannel = track(animation, held!, "translation");
    assert.deepEqual(track(animation, held!, "rotation").getSampler()!.getInput()!.getArray(), Float32Array.of(0, 0.5, 1));
    const keys: TypedArray = path.getSampler()!.getInput()!.getArray()!;
    assert.ok(Array.from(keys).includes(0.5));

    const before: number = 0.5 - 2 ** -20;
    const seen: Map<number, vec3> = new Map();
    for (const t of [1, 0.9, 0.75, 0.6, 0.5, before, 0.4, 0.25, 0.1, 0]) {
      pose(animation, t);
      const world: vec3 = held!.getWorldTranslation();
      seen.set(t, world);
      // While held the arm-local grip is constant. After release the local
      // path has |q''| <= g + 2ω|d'| + ω²|d| < 25 m/s² for drop d.
      near(world, ball(t), chord(keys, t, t < 0.5 ? 0 : 25) + 1e-6, `ball@${t}`);
      assert.ok(between(held!.getWorldRotation(), yawless(t < 0.5 ? raise(t) : 0)) <= 1e-6, `ball turn@${t}`);
    }
    // Release neither jumps nor moves the ball a second time with the arm.
    near(seen.get(before)!, seen.get(0.5)!, 2e-6, "release");
    checkMeasured(report, request.budgets, 3);
  });

  test("leaves out morph weights addressed to a part without targets and plays the rest", async (): Promise<void> => {
    const calls: number[] = [];
    const result: Awaited<ReturnType<typeof plan>> = await plan(open("glb"), lease(chest(), opening(calls, latchPath), room));
    assert.deepEqual(told(result), [["binding", JSON.stringify(["open", ...latchPath, "weights"])]]);
    const paths: (string | null)[] = (await written(result)).getRoot().listAnimations()[0]!.listChannels()
      .map((channel: AnimationChannel): string | null => channel.getTargetPath());
    assert.deepEqual(paths, ["rotation", "translation"]);
  });
});

describe.each(["glb", "gltf"] as const)("captured STEP openings in %s", (format: "glb" | "gltf"): void => {
  const scale: IAutoMovieExportSource.IChannel = {
    ...root, path: "scale", interpolation: "STEP", times: [0, 1],
  };

  async function reopen(files: readonly IAutoMovieExportFile[]): Promise<Document> {
    await checkGltfFiles(files);
    const io: WebIO = new WebIO();
    if (format === "glb") return io.readBinary(files[0]!.bytes);
    return io.readJSON({
      json: JSON.parse(new TextDecoder().decode(files[0]!.bytes)),
      resources: Object.fromEntries(files.slice(1).map((file: IAutoMovieExportFile): [string, Uint8Array<ArrayBuffer>] =>
        [file.name, new Uint8Array(file.bytes)])),
    });
  }

  function deliver(
    calls: string[],
    samples: number,
    count: number,
    fault?: "first" | "throw" | "later" | "binding" | "throwLater" | "cancelLater" | "providerCapacity",
    opening: number = 0,
  ): ReturnType<typeof AutoMovieExport.write> {
    const scratch: Float64Array = new Float64Array(3);
    const position: Float64Array = new Float64Array(3);
    const signal = { aborted: false };
    return AutoMovieExport.write({
      ...(fault === "cancelLater" && { signal }),
      request: {
        ...request,
        target: { ...request.target, format },
        limits: { ...request.limits, samples },
        evaluation: { type: "clips", clips: Array.from({ length: count }, (_, i: number) =>
          ({ id: "move", name: "take-" + i, start: 0, end: 1 })) },
      },
      source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
        revision: request.revision, basis: "right-handed-y-up", metersPerUnit: 1, captureBytes: 0,
        models: [createExportModel()], production: null, resources: [], outcomes: [], scenes: [],
        clips: [{
          id: "move", duration: 1,
          channels: [scale, { ...root, times: [0, 1] }],
          sample(t: number, side: "at" | "before" | "after"): Float64Array[] | IAutoMovieExportError {
            calls.push(t + side);
            if (fault === "cancelLater" && calls.length === 3) signal.aborted = true;
            if (fault === "providerCapacity" && calls.length === 3)
              return {
                domain: "export", severity: "error", kind: "capacity", path: "fixture.pool",
                value: 3, expected: "available frame", reason: "pool exhausted", fix: "release a frame",
              };
            if ((fault === "throw" && calls.length === 1) || (fault === "throwLater" && calls.length === 3))
              throw new Error("lost frame");
            if (((fault === "first" || fault === "binding") && calls.length === 1) ||
              (fault === "later" && calls.length === 3))
              return {
                domain: "export", severity: "error", kind: fault === "binding" ? "binding" : "revision", path: "fixture.pose",
                value: t, expected: "current pose", reason: "changed pose", fix: "acquire again",
              };
            scratch.fill(t === 1 && side === "at" ? 1 : opening);
            position[0] = 2 + t;
            return [scratch, position];
          },
        }],
        release(): void {
          calls.push("release");
          scratch.fill(77);
          position.fill(88);
        },
      }) },
    });
  }

  test.each([1, 8, 16])("charges exactly four observations per span across %i spans and detaches both rows", async (count: number): Promise<void> => {
    const calls: string[] = [];
    const result = await deliver(calls, count * 4, count);
    assert.deepEqual(calls, [...Array.from({ length: count }, () =>
      ["0at", "0after", "1at", "1before"]).flat(), "release"]);
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(result.warnings ?? [], []);
    const doc: Document = await reopen(result.value.files);
    const animations: Animation[] = doc.getRoot().listAnimations();
    assert.equal(animations.length, count);
    const node: Node = animations[0]!.listChannels()[0]!.getTargetNode()!;
    assert.deepEqual(node.getScale(), [0, 0, 0]);
    for (const [i, animation] of animations.entries()) {
      assert.equal(animation.getName(), "take-" + i);
      const gate: AnimationSampler = track(animation, node, "scale").getSampler()!;
      const move: AnimationSampler = track(animation, node, "translation").getSampler()!;
      assert.equal(gate.getInterpolation(), "STEP");
      assert.equal(gate.getInput(), move.getInput());
      assert.deepEqual(gate.getOutput()!.getArray(), Float32Array.of(0, 0, 0, 1, 1, 1));
      assert.deepEqual(move.getOutput()!.getArray(), Float32Array.of(2, 0, 0, 3, 0, 0));
      for (const t of [1, 0, 0.5, 1, 1 - Number.EPSILON / 2, 0]) {
        pose(animation, t);
        assert.deepEqual(node.getScale(), t === 1 ? [1, 1, 1] : [0, 0, 0]);
        assert.equal(node.getTranslation()[0], 2 + t);
      }
    }
  });

  test.each([false, true])("only the first selected span sets hidden rest (hidden first %s)", async (hidden: boolean): Promise<void> => {
    const calls: string[] = [];
    const first: number = hidden ? 1 : 0;
    const starts: number[] = [first, 1 - first];
    const result = await AutoMovieExport.write({
      request: {
        ...request,
        target: { ...request.target, format },
        limits: { ...request.limits, samples: 8 },
        evaluation: { type: "clips", clips: starts.map((start) =>
          ({ id: "move", name: "from-" + start, start, end: start + 1 })) },
      },
      source: lease(createExportModel(), {
        id: "move", duration: 2, channels: [{ ...scale, times: [0, 1, 2] }],
        sample(t: number, side: "at" | "before" | "after"): number[][] {
          calls.push(t + side);
          const zero: boolean = (t === 1 && side !== "before") || (t === 2 && side === "before");
          return [zero ? [0, 0, 0] : [1, 1, 1]];
        },
      }),
    });
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(calls, starts.flatMap((t) => [t + "at", t + "after", (t + 1) + "at", (t + 1) + "before"]));
    const animations = (await reopen(result.value.files)).getRoot().listAnimations();
    assert.deepEqual(animations.map((animation) => animation.getName()), starts.map((t) => "from-" + t));
    const node = animations[0]!.listChannels()[0]!.getTargetNode()!;
    assert.deepEqual(node.getScale(), hidden ? [0, 0, 0] : [1, 1, 1]);
    for (const [i, animation] of animations.entries()) {
      const gate = track(animation, node, "scale");
      const start: number = starts[i]!;
      assert.deepEqual(sampleGltfChannel(gate, 0), Array(3).fill(1 - start));
      assert.deepEqual(sampleGltfChannel(gate, 1), Array(3).fill(start));
    }
  });

  test("uses the double opening before binary32 underflow", async (): Promise<void> => {
    const calls: string[] = [];
    const result = await deliver(calls, 4, 1, undefined, Number.MIN_VALUE);
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(calls, ["0at", "0after", "1at", "1before", "release"]);
    assert.ok(result.warnings?.some(({ reason }) => reason.includes("flattens or mirrors")));
    const doc: Document = await reopen(result.value.files);
    const gate: AnimationChannel = doc.getRoot().listAnimations()[0]!.listChannels()[0]!;
    assert.equal(gate.getTargetPath(), "scale");
    assert.deepEqual(gate.getTargetNode()!.getScale(), [1, 1, 1]);
    assert.deepEqual(sampleGltfChannel(gate, 0), [0, 0, 0]);
  });

  test.each(["limit", "first", "later", "throw"] as const)("stops at %s without retrying the opening or a later span", async (
    cause: "limit" | "first" | "later" | "throw",
  ): Promise<void> => {
    const calls: string[] = [];
    const result = await deliver(calls, cause === "limit" ? 3 : 8, 2, cause === "limit" ? undefined : cause);
    assert.deepEqual(calls, cause === "first" || cause === "throw"
      ? ["0at", "release"] : ["0at", "0after", "1at", "release"]);
    assert.ok(!result.success);
    const first: IAutoMovieExportError = result.errors[0]!;
    if (cause === "limit")
      assert.deepEqual([first.kind, first.path, first.value], ["capacity", "limits.samples", 4]);
    else if (cause === "throw")
      assert.deepEqual([first.kind, first.path, first.reason], ["binding", "delivery", "lost frame"]);
    else
      assert.deepEqual([first.kind, first.path, first.value, first.reason],
        ["revision", "fixture.pose", cause === "first" ? 0 : 1, "changed pose"]);
  });

  test("keeps every use of a refused clip at rest after its first borrowed sample fails", async (): Promise<void> => {
    const calls: string[] = [];
    const result = await deliver(calls, 8, 2, "binding");
    assert.deepEqual(calls, ["0at", "release"]);
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(result.warnings?.map(({ kind, value }) => [kind, value]),
      [["binding", 0], ["loss", "animation"]]);
    const doc = await reopen(result.value.files);
    assert.equal(doc.getRoot().listAnimations().length, 0);
    assert.deepEqual(doc.getRoot().listScenes()[0]!.listChildren()[0]!.getScale(), [1, 1, 1]);
  });

  test("capture cutoff keeps both spans' scale findings behind the exhausted allowance", async () => {
    const calls: string[] = [];
    const result = await deliver(calls, 6, 2, undefined, Number.MIN_VALUE);
    assert.deepEqual(calls, ["0at", "0after", "1at", "1before", "0at", "0after", "release"]);
    assert.ok(!result.success);
    const [failure, ...prior] = result.errors;
    assert.deepEqual([failure!.kind, failure!.path, failure!.value], ["capacity", "limits.samples", 7]);
    assert.deepEqual(prior.map(({ path }) => JSON.parse(path)), [
      ["take-0", "model", "model-1", "scale"], ["take-1", "model", "model-1", "scale"],
    ]);
    for (const item of prior) assert.match(item.reason, /flattens or mirrors/u);
  });

  test.each(["providerCapacity", "cancelLater", "later"] as const)(
    "capture cutoff preserves prior evidence and the original %s refusal", async (fault) => {
      const calls: string[] = [];
      const result = await deliver(calls, 8, 2, fault, Number.MIN_VALUE);
      assert.deepEqual(calls, ["0at", "0after", "1at", "release"]);
      assert.ok(!result.success);
      assert.equal(result.errors.length, 2);
      const capacity = fault === "providerCapacity";
      const prior = result.errors[capacity ? 1 : 0]!;
      assert.match(prior.reason, /flattens or mirrors/u);
      const failure = result.errors[capacity ? 0 : 1]!;
      assert.deepEqual([failure.kind, failure.path, failure.value], capacity
        ? ["capacity", "fixture.pool", 3]
        : fault === "cancelLater" ? ["cancelled", "signal", null] : ["revision", "fixture.pose", 1]);
    },
  );

  test("keeps the earlier scale finding when the next key throws", async (): Promise<void> => {
    const calls: string[] = [];
    const result = await deliver(calls, 8, 2, "throwLater", Number.MIN_VALUE);
    assert.deepEqual(calls, ["0at", "0after", "1at", "release"]);
    assert.ok(!result.success);
    // On failure the public preparation lists preceding findings before the fatal error.
    assert.equal(result.errors.length, 2);
    assert.match(result.errors[0]!.reason, /flattens or mirrors/u);
    const fatal = result.errors[1]!;
    assert.deepEqual([fatal.kind, fatal.path, fatal.reason], ["binding", "delivery", "lost frame"]);
  });

  test("omits rigid joint scale with a finding and retains the attached translation", async (): Promise<void> => {
    const model: IAutoMovieModel = createExportModel();
    model.rig = createSkinRig([["arm", null, 0], ["tip", "arm", 2]]);
    model.parts[0]!.attachedBone = "tip";
    const source: string[] = ["model", model.id, "joint", "arm"];
    const result = await AutoMovieExport.write({
      request: { ...request, target: { ...request.target, format } },
      source: lease(model, {
        id: "move", duration: 1,
        channels: [{ ...scale, source }, { ...root, source, times: [0, 1] }],
        sample(t: number): number[][] { return [[0, 0, 0], [t, 0, 0]]; },
      }),
    });
    assert.ok(result.success, JSON.stringify(result));
    assert.deepEqual(result.warnings?.filter(({ reason }) => reason.includes("joint takes no scale"))
      .map(({ kind, path, value }) => [kind, path, value]), [["binding", JSON.stringify(source), "scale"]]);
    const doc: Document = await reopen(result.value.files);
    const animation: Animation = doc.getRoot().listAnimations()[0]!;
    assert.deepEqual(animation.listChannels().map((channel: AnimationChannel) => channel.getTargetPath()), ["translation"]);
    const tip: Node = destination(doc, result.value.report, ["model", model.id, "joint", "tip"]);
    for (const t of [1, 0, 0.5, 1]) {
      pose(animation, t);
      assert.deepEqual(tip.getWorldTranslation(), [2 + t, 0, 0]);
    }
  });
});
