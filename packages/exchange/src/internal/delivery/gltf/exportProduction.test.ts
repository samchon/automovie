import { AutoMovieFilmFrameClock } from "@automovie/film";
import assert from "node:assert/strict";
import type {
  IAutoMovieExportAdmission,
  IAutoMovieExportError,
  IAutoMovieExportFile,
  IAutoMovieExportProduction,
  IAutoMovieExportOptions,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  type Animation,
  type AnimationChannel,
  type AnimationSampler,
  type Document,
  type Mesh,
  type Node,
  type TypedArray,
  WebIO,
} from "@gltf-transform/core";
import { describe, test } from "vitest";

import { AutoMovieExport } from "../../../index";
import { checkGltfFiles } from "../../test/export/checkGltfFiles";
import { createExportModel } from "../../test/export/createExportModel";
import { createShotGeneration } from "../../test/export/createShotGeneration";
import type { IPlaybackShot } from "../../test/export/IPlaybackShot";
import type { IPlaybackTimeline } from "../../test/export/IPlaybackTimeline";
import { readProductionShots } from "../../test/export/readProductionShots";

const request: IAutoMovieExportProduction = {
  type: "production", production: "film", revision: "rev",
  evaluation: { type: "range", start: 0, end: 5 },
  target: { format: "glb", recipient: "glTF Transform 4.5", extensions: [], influences: 4 },
  required: ["timing", "camera", "geometry"], budgets: [],
  allow: [
    { feature: "geometry", loss: "approximated", source: null },
    { feature: "animation", loss: "approximated", source: null },
    { feature: "animation", loss: "baked", source: null },
    { feature: "timing", loss: "approximated", source: null },
  ],
  limits: { outputBytes: 100000, captureBytes: 4096, samples: 5 },
};

async function prepare(
  options: IAutoMovieExportProduction,
  changes: Partial<IAutoMovieExportSource.IShot> = {},
  configure?: (clip: IAutoMovieExportSource.IClip) => IAutoMovieExportSource.IClip,
): ReturnType<IAutoMovieExportAdmission["prepare"]> {
  const model: IAutoMovieModel = createExportModel();
  const transform: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  const start: number = options.evaluation.type === "frame" ? options.evaluation.frame : options.evaluation.start;
  const limit: number = options.evaluation.type === "frame" ? start + 1 : options.evaluation.end;
  const segments: IAutoMovieExportSource.ISegment[] = [];
  for (const origin of [0, 1]) {
    const end: number = Math.min(limit, origin === 0 ? 1 : 5);
    if (start >= end || origin >= limit) continue;
    segments.push({
      start: Math.max(start, origin), end, scene: "stage",
      binding: {
        origin, camera: "eye", aspectRatio: 2, topology: "constant", shot: "repeat",
        clip: origin === 0 ? "open" : "release", ...changes,
      },
    });
  }
  const clips: IAutoMovieExportSource.IClip[] = ["open", "release"].map(
    (id: string): IAutoMovieExportSource.IClip => ({
      id, duration: 1, channels: [{
        source: ["scene", "stage", "placement", "prop"], path: "translation",
        interpolation: "LINEAR", times: [0, 1],
      }],
      sample(time: number): number[][] {
        const authored: number = (changes.sourceStartSeconds ?? 0) + time * (changes.rate ?? 1);
        return [[id === "open" ? 30 : 1 + authored * 24, 0, 0]];
      },
    }),
  );
  const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
    request: options,
    source: { acquire: (): IAutoMovieExportSource.IGeneration => ({
      revision: "rev", captureBytes: 0, basis: "right-handed-y-up", metersPerUnit: 1,
      models: [model], clips: configure ? clips.map(configure) : clips, resources: [], outcomes: [], release(): void {},
      production: { id: "film", frames: 5, frameRate: { numerator: 24000, denominator: 1001 }, segments },
      scenes: [{
        id: "stage", name: null, lights: [],
        nodes: [{ id: "prop", model: model.id, transform, motion: null, pose: null }],
        cameras: [{
          id: "eye", transform, fovY: 60, near: 0.1, far: 100,
          depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 0.1 },
        }],
      }],
    }) },
  });
  assert.ok(admitted.success);
  return admitted.value.prepare();
}

async function deliver(
  options: IAutoMovieExportProduction,
  mapping?: Partial<IAutoMovieExportSource.IShot>,
): Promise<readonly IAutoMovieExportFile[]> {
  const plan: Awaited<ReturnType<typeof prepare>> = await prepare(options, mapping);
  assert.ok(plan.success, JSON.stringify(plan));
  const result: ReturnType<typeof plan.value.write> = plan.value.write();
  assert.ok(result.success);
  const files: readonly IAutoMovieExportFile[] = result.value.files;
  assert.equal(files.reduce((sum: number, file: IAutoMovieExportFile): number =>
    sum + file.bytes.length, 0), plan.value.bytes);
  return files;
}

describe("production frame coverage", (): void => {
  test("names each channel without a place and writes the other occurrence", async (): Promise<void> => {
    let calls: number = 0;
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare(request, {}, (clip: IAutoMovieExportSource.IClip): IAutoMovieExportSource.IClip => ({
      ...clip,
      channels: clip.id === "open" ? clip.channels : ["missing-a", "missing-b"].map(
        (id: string): IAutoMovieExportSource.IChannel => ({ ...clip.channels![0]!, source: ["scene", "stage", "placement", id] }),
      ),
      sample(): number[][] { ++calls; return [[0, 0, 0]]; },
    }));
    assert.ok(plan.success, JSON.stringify(plan));
    assert.equal(plan.value.report.activeCamera, undefined);
    plan.value.dispose();
    // The one read is the still pose of the opening frame.
    assert.deepEqual([calls, ...(plan.warnings ?? []).filter((error: IAutoMovieExportError): boolean => error.kind === "binding")
      .map((error: IAutoMovieExportError): string | number | null => error.value)],
      [1, '["release","scene","stage","placement","missing-a","translation"]',
        '["release","scene","stage","placement","missing-b","translation"]']);
  });

  test.each(["hold", "jump", "cubic"] as const)("separates a fractional-frame terminal %s from its actual clock", async (kind: "hold" | "jump" | "cubic"): Promise<void> => {
    const seen: [number, string][] = [];
    const begin: number = 2 / (24000 / 1001);
    const end: number = 3 / (24000 / 1001);
    const plan: Awaited<ReturnType<typeof prepare>> = await prepare({
      ...request, evaluation: { type: "range", start: 3, end: 5 },
      // The reads at both frames, and for a cubic its two rates.
      limits: { ...request.limits, samples: 6 },
      allow: request.allow.filter((item: IAutoMovieExportOptions.IGrant): boolean => item.feature !== "timing"),
    }, {}, (clip: IAutoMovieExportSource.IClip): IAutoMovieExportSource.IClip => ({
      ...clip, channels: [{ ...clip.channels![0]!, interpolation: kind === "cubic" ? "CUBICSPLINE" : "STEP",
        times: kind === "jump" ? [0, end] : [0], derivative: (): number[] => [1, 0, 0] }],
      sample(t: number, side: "at" | "before" | "after"): number[][] {
        seen.push([t, side]);
        return [[kind === "cubic" ? t : kind === "jump" && t === end && side === "at" ? 5 : 4, 0, 0]];
      },
    }));
    assert.deepEqual(seen, [[begin, "at"], [begin, "after"], [end, "at"], [end, "before"]]);
    assert.ok(plan.success, JSON.stringify(plan));
    if (kind !== "hold")
      assert.ok(plan.warnings?.some((error: IAutoMovieExportError): boolean =>
        error.kind === "interval" && error.value === end &&
        error.path === '["1","scene","stage","placement","prop","translation"]'));
    const output: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(output.success);
    const file: IAutoMovieExportFile = output.value.files[0]!;
    await checkGltfFiles([{ ...file, name: "scene.glb" }]);
    const doc: Document = await new WebIO().readBinary(file.bytes);
    const sampler: AnimationSampler = doc.getRoot().listAnimations()[0]!.listSamplers()[0]!;
    const written: TypedArray = sampler.getOutput()!.getArray()!;
    if (kind === "cubic") {
      // Each key holds an incoming rate, a value and an outgoing rate.
      assert.equal(sampler.getInterpolation(), "CUBICSPLINE");
      assert.equal(written.length, 18);
      assert.deepEqual([written[3], written[12]], [Math.fround(begin), Math.fround(end)]);
      return;
    }
    assert.equal(sampler.getInterpolation(), "STEP");
    assert.deepEqual(sampler.getInput()!.getArray(), kind === "hold" ? Float32Array.of(0) : Float32Array.of(0, end - begin));
    assert.deepEqual(written, kind === "hold" ? Float32Array.of(4, 0, 0) : Float32Array.of(4, 0, 0, 5, 0, 0));
  });

  test("derives shot timing from the owning frame clock across glTF and GLB trimming and opens on the frame when the second disagrees", async (): Promise<void> => {
    const rate = { numerator: 24000, denominator: 1001 };
    const clock: AutoMovieFilmFrameClock = new AutoMovieFilmFrameClock();
    const fps: number = rate.numerator / rate.denominator;
    const opening: number = 1 / fps + Number.EPSILON;
    const expectedBegin: number = clock.seconds(3, rate, 1, opening).value!;
    const expectedLast: number = clock.seconds(4, rate, 1, opening).value!;
    assert.notEqual(expectedBegin, 3 / fps - opening);
    assert.notEqual(expectedBegin, clock.seconds(3, rate, 1).value);
    const untrimmed: readonly IAutoMovieExportFile[] = await deliver(
      { ...request, evaluation: { type: "range", start: 1, end: 5 } },
      { outputStartSeconds: opening },
    );
    const untrimmedTimeline: IPlaybackTimeline = JSON.parse(new TextDecoder().decode(untrimmed[1]!.bytes));
    assert.equal(untrimmedTimeline.shots[0]!.begin, 0);
    assert.equal(untrimmedTimeline.shots[0]!.last, expectedLast);
    const trimmedByFormat: { timeline: IPlaybackTimeline; input: Float32Array; output: Float32Array }[] = [];
    for (const format of ["glb", "gltf"] as const) {
      const options: IAutoMovieExportProduction = {
        ...request,
        target: { ...request.target, format },
        evaluation: { type: "range", start: 3, end: 5 },
      };
      const files: readonly IAutoMovieExportFile[] = await deliver(options, { outputStartSeconds: opening });
      const [timeline, [shot]] = await readProductionShots(files);
      assert.equal(timeline.shots[0]!.outputStartSeconds, opening);
      assert.equal(timeline.shots[0]!.begin, expectedBegin);
      assert.equal(timeline.shots[0]!.last, expectedLast);
      const sampler: AnimationSampler = shot!.getRoot().listAnimations()[0]!.listSamplers()[0]!;
      trimmedByFormat.push({
        timeline,
        input: Float32Array.from(sampler.getInput()!.getArray()!),
        output: Float32Array.from(sampler.getOutput()!.getArray()!),
      });
    }
    assert.deepEqual(
      { ...trimmedByFormat[0]!.timeline.shots[0]!, asset: "shot-1/scene" },
      { ...trimmedByFormat[1]!.timeline.shots[0]!, asset: "shot-1/scene" },
    );
    assert.deepEqual(trimmedByFormat[0]!.input, trimmedByFormat[1]!.input);
    assert.deepEqual(trimmedByFormat[0]!.output, trimmedByFormat[1]!.output);
    // An opening outside the window of its frame, and one other than zero on frame 0,
    // gives way to the opening frame.
    for (const [start, end, bad] of [
      [3, 5, 0],
      [3, 5, 2 / fps],
      [3, 5, -0.01],
      [3, 5, Number.NaN],
      [3, 5, Infinity],
      [1, 5, 0],
      [1, 5, 2 / fps],
      [0, 1, Number.EPSILON],
      [0, 1, 0.01],
    ] as const) {
      const label: string = `[${start},${end}) opening=${bad}`;
      const plan: Awaited<ReturnType<typeof prepare>> = await prepare(
        { ...request, evaluation: { type: "range", start, end } },
        { outputStartSeconds: bad },
      );
      assert.ok(plan.success, label);
      assert.ok(plan.warnings?.some((error: IAutoMovieExportError): boolean =>
        error.kind === "interval" && error.path === "production.segments" && error.value === start), label);
      const output: ReturnType<typeof plan.value.write> = plan.value.write();
      assert.ok(output.success, label);
      const timeline: IPlaybackTimeline = JSON.parse(new TextDecoder().decode(output.value.files.at(-1)!.bytes));
      assert.equal(timeline.shots[0]!.outputStartSeconds, undefined, label);
      assert.equal(timeline.shots[0]!.begin, clock.seconds(start, rate, start === 0 ? 0 : 1).value, label);
    }
  });

  test("replays a relocated affine trim from the manifest alone in nonmonotonic order", async (): Promise<void> => {
    for (const start of [0, 2]) {
      const files: readonly IAutoMovieExportFile[] = await deliver({
        ...request, evaluation: { type: "range", start, end: 5 },
      }, { rate: 1.5, sourceStartSeconds: 0.375 });
      const assets: Map<string, Uint8Array<ArrayBuffer>> = new Map();
      for (const file of files) assets.set("moved/" + file.name, file.bytes);
      const timeline: IPlaybackTimeline = JSON.parse(new TextDecoder().decode(assets.get("moved/timeline.json")!));
      assert.equal(timeline.version, 1);
      assert.equal(timeline.interval, "half-open");
      assert.equal(timeline.terminal, "hold-last-frame");
      const step: number = timeline.frameRate.denominator / timeline.frameRate.numerator;
      for (const original of [4, 0, 2, 1, 3, 4]) {
        if (original < start) continue;
        const index: number = original - start;
        const matches: IPlaybackShot[] = timeline.shots.filter((shot: IPlaybackShot): boolean =>
          index >= shot.offset && index < shot.offset + shot.end - shot.start);
        assert.equal(matches.length, 1);
        const shot: IPlaybackShot = matches[0]!;
        assert.equal(shot.start + index - shot.offset, original);
        const document: Document = await new WebIO().readBinary(assets.get("moved/" + shot.asset)!);
        const camera: number = Number(shot.camera.slice("/nodes/".length));
        assert.ok(document.getRoot().listNodes()[camera]!.getCamera());
        const time: number = (index - shot.offset) * step;
        const authored: number = shot.sourceStartSeconds + (shot.begin + time) * shot.rate;
        if (original === 0) {
          assert.equal(document.getRoot().listAnimations().length, 0);
          assert.equal(document.getRoot().listNodes()[1]!.getTranslation()[0], 30);
          continue;
        }
        const sampler: AnimationSampler = document.getRoot().listAnimations()[0]!.listSamplers()[0]!;
        const x: TypedArray = sampler.getOutput()!.getArray()!;
        const end: number = sampler.getInput()!.getArray()![1]!;
        const actual: number = x[0]! + Math.min(1, time / end) * (x[3]! - x[0]!);
        // One source frame advances the 24 m/s slider by 1.5015 m at 3/2 speed.
        const expected: number = 10 + (original - 1) * 1.5015;
        assert.ok(Math.abs(1 + 24 * authored - expected) <= 16 * Number.EPSILON);
        // Endpoint half-ULP below 16 m plus 36 m/s times the clock half-ULP below 0.25 s.
        assert.ok(Math.abs(actual - expected) <= 1 / 2097152 + 36 / 134217728);
      }
    }
  });
  test("isolates a one-frame cut and retains the untrimmed shot clock on a partial delivery", async (): Promise<void> => {
    const full: readonly IAutoMovieExportFile[] = await deliver(request);
    assert.deepEqual(full.map((file: IAutoMovieExportFile): string => file.name),
      ["shot-0/scene.glb", "shot-1/scene.glb", "timeline.json"]);
    const trimmed: readonly IAutoMovieExportFile[] = await deliver({
      ...request, evaluation: { type: "range", start: 3, end: 5 },
    });
    assert.equal(trimmed[0]!.name, "shot-1/scene.glb");
    const [opening, release, tail]: Document[] = await Promise.all(
      [full[0]!, full[1]!, trimmed[0]!].map(async (file: IAutoMovieExportFile): Promise<Document> => {
        await checkGltfFiles([{ ...file, name: "scene.glb" }]);
        return new WebIO().readBinary(file.bytes);
      }),
    );
    assert.equal(opening!.getRoot().listAnimations().length, 0);
    assert.equal(opening!.getRoot().listNodes()[1]!.getTranslation()[0], 30);
    for (const [document, initial] of [[release!, 1], [tail!, 3.002]] as const) {
      const sampler: AnimationSampler = document.getRoot().listAnimations()[0]!.listSamplers()[0]!;
      // The final sample is frame 4 in both cuts. Their local clocks
      // therefore span three and one frame intervals respectively.
      const intervals: number = document === release ? 3 : 1;
      const times: TypedArray = sampler.getInput()!.getArray()!;
      assert.equal(times.length, 2);
      assert.equal(times[0], 0);
      assert.equal(times[1], Math.fround(intervals * 1001 / 24000));
      const values: TypedArray = sampler.getOutput()!.getArray()!;
      assert.equal(values.length, 6);
      // At four metres the maximum half-ULP on this interval is 2^-22 m.
      assert.ok(Math.abs(values[0]! - initial) <= 1 / 4194304);
      assert.ok(Math.abs(values[3]! - 4.003) <= 1 / 4194304);
    }
    assert.deepEqual(JSON.parse(new TextDecoder().decode(trimmed[1]!.bytes)), {
      version: 1, interval: "half-open", terminal: "hold-last-frame",
      frameRate: { numerator: 24000, denominator: 1001 },
      shots: [{
        asset: "shot-1/scene.glb", camera: "/nodes/0", origin: 1, start: 3, end: 5, offset: 0,
        sourceStartSeconds: 0, rate: 1, begin: 2002 / 24000, last: 3003 / 24000,
      }],
    });
  });

  test("budgets the manifest and all documents together in either format", async (): Promise<void> => {
    for (const format of ["gltf", "glb"] as const) {
      const options: IAutoMovieExportProduction = { ...request, target: { ...request.target, format } };
      const files: readonly IAutoMovieExportFile[] = await deliver(options);
      let total: number = 0;
      for (const file of files) total += file.bytes.length;
      for (const prefix of ["shot-0/", "shot-1/"])
        await checkGltfFiles(files.filter((file: IAutoMovieExportFile): boolean => file.name.startsWith(prefix))
          .map((file: IAutoMovieExportFile): IAutoMovieExportFile => ({ ...file, name: file.name.slice(prefix.length) })));
      for (const limits of [{ ...request.limits, outputBytes: total - 1 },
        ...[2, 3, 4].map((samples: number): typeof request.limits => ({ ...request.limits, samples }))]) {
        const result: Awaited<ReturnType<typeof prepare>> = await prepare({ ...options, limits });
        assert.ok(!result.success);
        assert.equal(result.errors[0]!.kind, "capacity");
      }
    }
  });

  test("reports each shot of changing topology and writes the surface of its opening", async (): Promise<void> => {
    const result: Awaited<ReturnType<typeof prepare>> = await prepare(request, { topology: "changing" });
    assert.ok(result.success, JSON.stringify(result));
    result.value.dispose();
    const topology: readonly IAutoMovieExportError[] = (result.warnings ?? []).filter(
      (error: IAutoMovieExportError): boolean => error.path === "production.segments");
    assert.deepEqual(topology.map((error: IAutoMovieExportError): string | number | null => error.value), [0, 1]);
  });
});

describe("production prop handoff and sampled deformation", (): void => {
  const placement: string[] = ["scene", "stage", "placement", "prop"];
  const surface: string[] = [...placement, "part", "skin"];
  // The release shot opens at output frame 1. Its local clock reaches the
  // handoff at frame 3 and its last displayed pose at frame 4.
  const release: number = 2002 / 24000;
  const last: number = 3003 / 24000;
  const grip: number[] = [0.25, 1, 0];

  /** Held in the hand until the release, then slid along +X at 1.5 m/s. */
  function slide(t: number): number[] {
    return [t <= release ? 0.25 : 0.25 + 1.5 * (t - release), 1, 0];
  }

  /** Normalized swelling that reaches its full target at the last pose. */
  function swell(t: number): number {
    return (t / last) ** 2;
  }

  function handoff(seen: [number, string][], jump: number = 0): IAutoMovieExportSource.IClip[] {
    return [{
      id: "grip", duration: 0,
      channels: [{ source: placement, path: "translation", interpolation: "STEP", times: [0] }],
      sample(): number[][] { return [grip]; },
    }, {
      id: "slide", duration: 1,
      channels: [{ source: placement, path: "translation", interpolation: "LINEAR", times: [0, release, 1] }],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
        seen.push([t, side]);
        const value: number[] = slide(t);
        if (t > release || (t === release && side !== "before")) value[0]! += jump;
        return [value];
      },
    }];
  }

  function deformation(calls: number[]): IAutoMovieExportSource.IClip[] {
    return [{
      id: "swell", duration: 1,
      channels: [{ source: surface, path: "weights", interpolation: "sampled", times: [] }],
      sample(t: number): number[][] {
        calls.push(t);
        return [[swell(t)]];
      },
    }];
  }

  function skin(): IAutoMovieModel {
    const model: IAutoMovieModel = createExportModel();
    model.parts.push({
      id: "skin", name: null, attachedBone: null, material: "mat-1", transform: null,
      geometry: { type: "mesh", mesh: {
        indices: [0, 1, 2], positions: [0, 0, 0, 0.5, 0, 0, 0, 0.5, 0], normals: null, skin: null, uvs: null,
        targets: [{ name: "swell", positions: [0, 0, 0.25], indices: [2], normals: null }],
      } },
    });
    return model;
  }

  async function stage(
    options: IAutoMovieExportProduction,
    clips: readonly IAutoMovieExportSource.IClip[],
    bindings: readonly [Partial<IAutoMovieExportSource.IShot>, Partial<IAutoMovieExportSource.IShot>],
    model: IAutoMovieModel = createExportModel(),
  ): ReturnType<IAutoMovieExportAdmission["prepare"]> {
    const start: number = options.evaluation.type === "frame" ? options.evaluation.frame : options.evaluation.start;
    const admitted: ReturnType<typeof AutoMovieExport.admit> = AutoMovieExport.admit({
      request: options,
      source: { acquire: (): IAutoMovieExportSource.IGeneration => createShotGeneration(model, clips, start, bindings) },
    });
    assert.ok(admitted.success, JSON.stringify(admitted));
    return admitted.value.prepare();
  }

  function carry(format: "gltf" | "glb", start: number, samples: number): IAutoMovieExportProduction {
    return {
      ...request, target: { ...request.target, format },
      evaluation: { type: "range", start, end: 5 }, limits: { ...request.limits, samples },
    };
  }

  function written(plan: Awaited<ReturnType<typeof stage>>): readonly IAutoMovieExportFile[] {
    assert.ok(plan.success, JSON.stringify(plan));
    const output: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(output.success);
    return output.value.files;
  }

  function track(document: Document): AnimationChannel {
    const animations: Animation[] = document.getRoot().listAnimations();
    assert.equal(animations.length, 1);
    const channels: AnimationChannel[] = animations[0]!.listChannels();
    assert.equal(channels.length, 1);
    assert.equal(channels[0]!.getSampler()!.getInterpolation(), "LINEAR");
    return channels[0]!;
  }

  function names(document: Document): (string | null)[] {
    return document.getRoot().listNodes().map((node: Node): string | null => node.getName());
  }

  test.each(["gltf", "glb"] as const)("hands a gripped prop across a one-frame cut into an independent %s shot", async (format: "gltf" | "glb"): Promise<void> => {
    const seen: [number, string][] = [];
    // One snapshot of the grip plus 3n - 2 reads for the three boundaries.
    const files: readonly IAutoMovieExportFile[] = written(
      await stage(carry(format, 0, 8), handoff(seen), [{ clip: "grip" }, { clip: "slide" }]));
    assert.deepEqual(seen, [[0, "at"], [0, "after"], [release, "at"], [release, "before"], [release, "after"],
      [last, "at"], [last, "before"]]);
    const [timeline, [held, slid]] = await readProductionShots(files);
    assert.deepEqual(timeline.shots.map((shot: IPlaybackShot): unknown[] =>
      [shot.asset, shot.camera, shot.start, shot.end, shot.offset, shot.begin, shot.last]), [
      [`shot-0/scene.${format}`, "/nodes/0", 0, 1, 0, 0, 0],
      [`shot-1/scene.${format}`, "/nodes/0", 1, 5, 1, 0, last],
    ]);
    assert.deepEqual(names(held!), names(slid!));
    // The grip shot holds one evaluated pose with nothing to interpolate.
    assert.equal(held!.getRoot().listAnimations().length, 0);
    assert.deepEqual(held!.getRoot().listNodes()[1]!.getTranslation(), grip);
    // The release shot restarts from the same grip and keeps the handoff key.
    const channel: AnimationChannel = track(slid!);
    assert.equal(channel.getTargetNode(), slid!.getRoot().listNodes()[1]);
    assert.equal(channel.getTargetPath(), "translation");
    assert.deepEqual(channel.getSampler()!.getInput()!.getArray(), Float32Array.of(0, release, last));
    assert.deepEqual(channel.getSampler()!.getOutput()!.getArray(), Float32Array.of(...grip, ...slide(release), ...slide(last)));
  });

  test.each([2, 3])("trims a released prop from output frame %i without moving the handoff", async (start: number): Promise<void> => {
    const seen: [number, string][] = [];
    const files: readonly IAutoMovieExportFile[] = written(
      await stage(carry("glb", start, 7), handoff(seen), [{ clip: "grip" }, { clip: "slide" }]));
    const begin: number = (start - 1) * 1001 / 24000;
    const [timeline, [slid]] = await readProductionShots(files);
    assert.equal(timeline.shots.length, 1);
    assert.deepEqual(timeline.shots[0], {
      asset: "shot-1/scene.glb", camera: "/nodes/0", origin: 1, start, end: 5, offset: 0,
      sourceStartSeconds: 0, rate: 1, begin, last,
    });
    // A cut on the handoff itself owns its right side, so no left limit is read.
    const keys: number[] = begin < release ? [begin, release, last] : [begin, last];
    assert.deepEqual(seen, begin < release
      ? [[begin, "at"], [begin, "after"], [release, "at"], [release, "before"], [release, "after"], [last, "at"], [last, "before"]]
      : [[begin, "at"], [begin, "after"], [last, "at"], [last, "before"]]);
    const channel: AnimationChannel = track(slid!);
    assert.deepEqual(channel.getSampler()!.getInput()!.getArray(),
      Float32Array.from(keys, (time: number): number => time - begin));
    assert.deepEqual(channel.getSampler()!.getOutput()!.getArray(), Float32Array.from(keys.flatMap(slide)));
  });

  test("reports a teleporting handoff inside a shot but not on the opening cut", async (): Promise<void> => {
    const inside: Awaited<ReturnType<typeof stage>> = await stage(carry("glb", 0, 8), handoff([], 0.5),
      [{ clip: "grip" }, { clip: "slide" }]);
    assert.ok(inside.success, JSON.stringify(inside));
    inside.value.dispose();
    assert.deepEqual(inside.warnings?.map((error: IAutoMovieExportError): unknown[] => [error.kind, error.path, error.value]),
      [["interval", JSON.stringify(["1", ...placement, "translation"]), release]]);
    const files: readonly IAutoMovieExportFile[] = written(await stage(carry("glb", 3, 4), handoff([], 0.5),
      [{ clip: "grip" }, { clip: "slide" }]));
    const [, [slid]] = await readProductionShots(files);
    assert.deepEqual(track(slid!).getSampler()!.getOutput()!.getArray(),
      Float32Array.of(0.75, 1, 0, slide(last)[0]! + 0.5, 1, 0));
  });

  test("charges every occurrence against one sample limit", async (): Promise<void> => {
    const seen: [number, string][] = [];
    const plan: Awaited<ReturnType<typeof stage>> = await stage(carry("glb", 0, 7), handoff(seen),
      [{ clip: "grip" }, { clip: "slide" }]);
    assert.ok(!plan.success);
    assert.deepEqual(plan.errors.map((error: IAutoMovieExportError): unknown[] => [error.kind, error.path, error.value]),
      [["capacity", "limits.samples", 8]]);
    assert.equal(seen.length, 6);
  });

  function sculpt(format: "gltf" | "glb"): IAutoMovieExportProduction {
    return {
      ...carry(format, 0, 64),
      // Chord error of (t/L)² over a quarter of the shot is 1/64.
      budgets: [{ feature: "animation", metric: "weight", maximum: 1 / 64, coverage: "sampled" }],
    };
  }

  test.each(["gltf", "glb"] as const)("bakes constant-topology swelling within its sampled weight budget in %s", async (format: "gltf" | "glb"): Promise<void> => {
    const calls: number[] = [];
    const plan: Awaited<ReturnType<typeof stage>> = await stage(sculpt(format), deformation(calls),
      [{}, { clip: "swell" }], skin());
    assert.ok(plan.success, JSON.stringify(plan));
    assert.ok(calls.every((t: number): boolean => t >= 0 && t <= last));
    const outcome: IAutoMovieExportOutcome = plan.value.report.outcomes.find((item: IAutoMovieExportOutcome): boolean =>
      item.feature === "animation" && item.source.at(-1) === "weights")!;
    assert.equal(outcome.status, "baked");
    assert.equal(outcome.destination!.file, `shot-1/scene.${format}`);
    const evidence: IAutoMovieExportOutcome["evidence"][number] = outcome.evidence[0]!;
    assert.ok(evidence.type === "measured" && evidence.metric === "weight" && evidence.bound === null);
    assert.ok(evidence.maximum <= 1 / 64);
    const output: ReturnType<typeof plan.value.write> = plan.value.write();
    assert.ok(output.success);
    const [, [rest, swollen]] = await readProductionShots(output.value.files);
    assert.equal(rest!.getRoot().listAnimations().length, 0);
    for (const document of [rest!, swollen!])
      assert.deepEqual(document.getRoot().listMeshes().map((mesh: Mesh): number =>
        mesh.listPrimitives()[0]!.listTargets().length).sort((a: number, b: number): number => a - b), [0, 1]);
    const channel: AnimationChannel = track(swollen!);
    assert.equal(channel.getTargetPath(), "weights");
    const times: TypedArray = channel.getSampler()!.getInput()!.getArray()!;
    const weights: TypedArray = channel.getSampler()!.getOutput()!.getArray()!;
    assert.equal(times[0], 0);
    assert.equal(times.at(-1), Math.fround(last));
    for (let i: number = 0; i < times.length; ++i) {
      // Float32 rounding of a key time near L shifts (t/L)² by at most 2^-22.
      assert.ok(Math.abs(weights[i]! - swell(times[i]!)) <= 2 ** -22, `key@${times[i]}`);
      if (i === 0) continue;
      // The chord error of a parabola peaks at the midpoint at h²/(4L²).
      const middle: number = (times[i - 1]! + times[i]!) / 2;
      const chord: number = (weights[i - 1]! + weights[i]!) / 2;
      assert.ok(Math.abs(chord - swell(middle)) <= 1 / 64 + 2 ** -22, `chord@${middle}`);
    }
  });

  test("reports sampled deformation without a budget or bake permission and ends at the sample and byte limits", async (): Promise<void> => {
    const accepted: Awaited<ReturnType<typeof stage>> = await stage(sculpt("glb"), deformation([]), [{}, { clip: "swell" }], skin());
    const total: number = written(accepted).reduce((sum: number, file: IAutoMovieExportFile): number => sum + file.bytes.length, 0);
    const base: IAutoMovieExportProduction = sculpt("glb");
    const cases: [IAutoMovieExportProduction, string, string, string | number | null, boolean][] = [
      // Without a budget the writer keeps a finer error of its own, which takes more reads.
      [{ ...base, budgets: [], limits: { ...base.limits, samples: 256 } },
        "loss", JSON.stringify(["1", ...surface, "weights"]), "weight", true],
      [{ ...base, allow: base.allow.filter((item: IAutoMovieExportOptions.IGrant): boolean => item.loss !== "baked") },
        "loss", JSON.stringify(["shot", "1", "clip", "take", ...surface, "weights"]), "animation", true],
      [{ ...base, limits: { ...base.limits, samples: 4 } }, "capacity", "limits.samples", 5, false],
      [{ ...base, limits: { ...base.limits, outputBytes: total - 1 } }, "capacity", "limits.outputBytes", null, false],
    ];
    for (const [options, kind, path, value, success] of cases) {
      const plan: Awaited<ReturnType<typeof stage>> = await stage(options, deformation([]), [{}, { clip: "swell" }], skin());
      assert.equal(plan.success, success, path);
      if (plan.success) plan.value.dispose();
      const told: readonly IAutoMovieExportError[] = plan.success ? plan.warnings ?? [] : plan.errors;
      assert.deepEqual(told.map((error: IAutoMovieExportError): unknown[] => [error.kind, error.path]), [[kind, path]]);
      if (value !== null) assert.equal(told[0]!.value, value);
    }
  });

  const unbaked: IAutoMovieExportOptions.IGrant[] = request.allow.filter(
    (item: IAutoMovieExportOptions.IGrant): boolean => item.loss !== "baked");

  test("reports every unpermitted snapshot and sampled bake in source order", async (): Promise<void> => {
    const held: Awaited<ReturnType<typeof stage>> = await stage({ ...carry("glb", 0, 8), allow: unbaked },
      handoff([]), [{ clip: "grip" }, { clip: "slide" }]);
    const swollen: Awaited<ReturnType<typeof stage>> = await stage({ ...sculpt("glb"), allow: unbaked },
      deformation([]), [{ clip: "swell" }, { clip: "swell" }], skin());
    assert.deepEqual([held, swollen].map((plan: Awaited<ReturnType<typeof stage>>): unknown[][] => {
      assert.ok(plan.success, JSON.stringify(plan));
      plan.value.dispose();
      return (plan.warnings ?? []).map((error: IAutoMovieExportError): unknown[] => [error.kind, error.path, error.value]);
    }), [
      [["loss", JSON.stringify(["shot", "0", "clip", "grip", ...placement, "translation"]), "animation"]],
      [["loss", JSON.stringify(["shot", "0", "clip", "swell", ...surface, "weights"]), "animation"],
        ["loss", JSON.stringify(["shot", "1", "clip", "take", ...surface, "weights"]), "animation"]],
    ]);
  });

  test.each(["1", "0"])("matches a bake grant scoped to shot %s against the delivered source", async (shot: string): Promise<void> => {
    const source: string[] = ["shot", shot, "clip", "take", ...surface, "weights"];
    const plan: Awaited<ReturnType<typeof stage>> = await stage({
      ...sculpt("glb"), allow: [...unbaked, { feature: "animation", loss: "baked", source }],
    }, deformation([]), [{}, { clip: "swell" }], skin());
    written(plan);
    assert.deepEqual((plan.warnings ?? []).map((error: IAutoMovieExportError): unknown[] => [error.kind, error.path]),
      shot === "1" ? [] : [["loss", JSON.stringify(["shot", "1", "clip", "take", ...surface, "weights"])]]);
  });
});
