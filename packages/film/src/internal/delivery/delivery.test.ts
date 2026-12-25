import type { IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { DeliveryPlan } from "./DeliveryPlan";
import type { IDeliverySpan } from "./IDeliverySpan";
import { captureDelivery } from "./captureDelivery";
import { deliveryTrackError } from "./deliveryTrackError";
import { measureDeliveryInfluences } from "./measureDeliveryInfluences";
import { deliverySpans } from "./deliverySpans";
import { measureDelivery } from "./measureDelivery";
import { trackResidual } from "./trackResidual";

test("rejects invalid rotations before comparing equivalent orientations", (): void => {
  const valid: number[] = [1, 2, 3, 4];
  assert.equal(trackResidual("rotation", valid, [-1, -2, -3, -4]), 0);
  for (const value of [0, Infinity, NaN]) {
    const invalid: number[] = [0, value, 0, 0];
    assert.equal(trackResidual("rotation", invalid, invalid), Infinity);
    assert.equal(trackResidual("rotation", valid, invalid), Infinity);
  }
});

const options: Omit<IAutoMovieExportOptions, "revision"> = {
  limits: { captureBytes: 10000, outputBytes: 10000, samples: 19 },
  target: { format: "glb", recipient: "reader", extensions: [], influences: 4 }, required: [],
  allow: [{ feature: "animation", loss: "approximated", source: null },
    { feature: "animation", loss: "baked", source: null }],
  budgets: [{ feature: "animation", metric: "position-m", maximum: 0.016, coverage: "sampled" }],
};
const binding: IAutoMovieFilmDeliveryPlan.IBinding = { type: "node", node: 1, property: "translation",
  entryId: "move", path: ["move", "model", "rig", "translation"] };
const span: IDeliverySpan = { entryId: "move", output: [0, 1], source: null, origin: 0,
  localStart: 0, localEnd: 1, clip: {
    id: "move", duration: 1, channels: [{ source: ["model", "rig"], path: "translation", times: [], interpolation: "sampled" }],
    sample: (time: number): number[][] => [[time * time, 0, 0]],
  } };

test("shares adaptive probes and preserves both endpoint limits within the exact sample budget", (): void => {
  const capture: ReturnType<typeof captureDelivery> = captureDelivery(span, [binding], 19, options);
  assert.ok(capture.success);
  assert.equal(capture.value.samples, 19);
  assert.deepEqual(capture.value.channels[0]?.times, [0, 0.25, 0.5, 0.75, 1]);
  assert.equal(captureDelivery(span, [binding], 18, options).success, false);
  const expected: IAutoMovieFilmDeliveryPlan.IContent = { channels: capture.value.channels, resources: [] };
  const result: ReturnType<typeof measureDelivery> = measureDelivery(expected, structuredClone(expected), [capture.value], options, []);
  assert.ok(result.success && result.value.type === "accepted");
  assert.deepEqual(result.value.outcomes.map((item) => [item.feature, item.status]),
    [["timing", "preserved"], ["animation", "baked"]]);
  assert.deepEqual(result.value.outcomes[1]?.source, ["clip", "move", "model", "rig", "translation"]);
  const evidence = result.value.outcomes[1]?.evidence[0];
  assert.ok(evidence?.type === "measured");
  assert.equal(evidence.maximum, 1 / 64);
  assert.equal(evidence.bound, null);
  const bad: IAutoMovieFilmDeliveryPlan.IContent = { resources: [], channels: [
    { ...binding, node: 3, times: [0, 1], values: [[0, 0, 0], [1, 0, 0]], interpolation: "LINEAR" },
  ] };
  assert.equal(measureDelivery(expected, bad, [capture.value], options, []).success, false);
});

test("rejects a replaced probe and releases borrowed rows without retaining source aliases", (): void => {
  const capture: ReturnType<typeof captureDelivery> = captureDelivery(span, [binding], 19, options);
  assert.ok(capture.success);
  const plan: DeliveryPlan = new DeliveryPlan({}, [capture.value], [], [], options,
    (data: IAutoMovieFilmDeliveryPlan.IContent): string => JSON.stringify(data));
  const probe: IAutoMovieFilmDeliveryPlan.IProbe = plan.segments[0]!.probes[0]!;
  const reservation: IAutoMovieFilmDeliveryPlan.IReservation = plan.reservations[0]!;
  assert.equal(reservation.capture(structuredClone(probe)).success, false);
  const first: ReturnType<typeof reservation.capture> = reservation.capture(probe);
  assert.ok(first.success);
  first.value[0]![0] = 7;
  assert.equal(reservation.capture(probe).value?.[0]?.[0], 0);
  plan.release();
  assert.equal(reservation.capture(probe).success, false);
});

test("checks the actual STEP state separately from the incoming limit", (): void => {
  const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [
    { source: ["model", "rig"], path: "translation", times: [0, 0.5, 1], interpolation: "STEP" },
  ], sample: (t: number, side: "before" | "at" | "after"): number[][] =>
    [[t > 0.5 || (t === 0.5 && side !== "before") ? 1 : 0, 0, 0]] };
  const exact = captureDelivery({ ...span, clip }, [binding], 7, options);
  assert.ok(exact.success && !exact.warnings);
  const early = captureDelivery({ ...span, clip: { ...clip, sample: (t: number): number[][] =>
    [[t >= 0.5 ? 1 : 0, 0, 0]] } }, [binding], 7, options);
  assert.ok(early.success);
  assert.deepEqual(early.value.channels, exact.value.channels);
  assert.deepEqual(early.warnings?.map(({ kind, value }) => [kind, value]), [["interval", 0.5]]);
});

test("holds the last encoded frame and captures one exact state for a one-frame clip", (): void => {
  const sides: string[] = [];
  const generation: IAutoMovieExportSource.IGeneration = {
    basis: "right-handed-y-up", metersPerUnit: 1, revision: "v", captureBytes: 0,
    scenes: [], models: [], resources: [], outcomes: [], release(): void {},
    clips: [{ ...span.clip!, sample(t: number, side: "before" | "at" | "after"): number[][] {
      sides.push(side);
      return [[t, 0, 0]];
    } }],
    production: { id: "film", frames: 24, frameRate: { numerator: 24, denominator: 1 },
      segments: [{ start: 0, end: 24, scene: "stage", binding: {
        shot: "shot", camera: null, origin: 0, aspectRatio: 1, clip: "move", topology: "constant",
      } }] },
  };
  const clock: AutoMovieFilmFrameClock = new AutoMovieFilmFrameClock();
  function range(start: number): IDeliverySpan {
    const spans: IDeliverySpan[] | null = deliverySpans({ ...options, type: "production", production: "film",
      revision: "v", evaluation: { type: "range", start, end: 24 } }, generation, clock);
    assert.ok(spans && spans.length === 1);
    return spans[0]!;
  }
  assert.deepEqual(range(0).output, [0, 23 / 24]);
  const final: IDeliverySpan = range(23);
  const target: IAutoMovieFilmDeliveryPlan.IBinding = { ...binding, entryId: "0", path: ["0", ...binding.path.slice(1)] };
  const captured: ReturnType<typeof captureDelivery> = captureDelivery(final, [target], 1, { ...options, budgets: [] });
  assert.ok(captured.success);
  assert.deepEqual(sides, ["at"]);
  assert.deepEqual(captured.value.channels, [{ ...target, times: [0], values: [[23 / 24, 0, 0]], interpolation: "STEP" }]);
  assert.deepEqual(captured.value.segment.probes, [{ second: 23 / 24, channels: [target.path] }]);
});

test("derives exact shot-local spans via the frame clock and refuses invalid opening ownership", (): void => {
  const clock: AutoMovieFilmFrameClock = new AutoMovieFilmFrameClock();
  for (const rate of [
    { numerator: 24000, denominator: 1001 },
    { numerator: 30000, denominator: 1001 },
  ] as const) {
    const opening: number = clock.seconds(1, rate).value!;
    const generation = (
      segments: IAutoMovieExportSource.ISegment[],
    ): IAutoMovieExportSource.IGeneration => ({
      basis: "right-handed-y-up", metersPerUnit: 1, revision: "v", captureBytes: 0,
      scenes: [], models: [], resources: [], outcomes: [], clips: [], release(): void {},
      production: { id: "film", frames: 12, frameRate: rate, segments },
    });
    const probe = (
      start: number,
      end: number,
      segments: IAutoMovieExportSource.ISegment[],
    ): IDeliverySpan[] | null =>
      deliverySpans({
        ...options, type: "production", production: "film", revision: "v",
        evaluation: { type: "range", start, end },
      }, generation(segments), clock);
    const trimmed: IDeliverySpan[] | null = probe(3, 5, [{
      start: 3, end: 5, scene: "stage",
      binding: {
        shot: "s", camera: null, origin: 1, outputStartSeconds: opening,
        aspectRatio: 1, clip: null, topology: "constant",
      },
    }]);
    assert.ok(trimmed && trimmed.length === 1);
    assert.equal(trimmed[0]!.localStart, clock.seconds(3, rate, 1, opening).value);
    assert.equal(trimmed[0]!.localEnd, clock.seconds(4, rate, 1, opening).value);
    // Reject invalid opening ownership (both untrimmed and trimmed) and misaligned follow-up cuts.
    for (const bad of [
      { start: 0, end: 2, origin: 0, outputStartSeconds: Number.EPSILON },
      { start: 1, end: 3, origin: 1, outputStartSeconds: 0 },
      { start: 3, end: 5, origin: 1, outputStartSeconds: 0 },
      { start: 3, end: 5, origin: 1, outputStartSeconds: clock.seconds(2, rate).value! },
    ]) {
      assert.equal(probe(bad.start, bad.end, [{
        start: bad.start, end: bad.end, scene: "stage",
        binding: {
          shot: "s", camera: null, origin: bad.origin, outputStartSeconds: bad.outputStartSeconds,
          aspectRatio: 1, clip: null, topology: "constant",
        },
      }]), null);
    }
    assert.equal(probe(0, 4, [
      {
        start: 0, end: 2, scene: "stage",
        binding: { shot: "a", camera: null, origin: 0, aspectRatio: 1, clip: null, topology: "constant" },
      },
      {
        start: 2, end: 4, scene: "stage",
        binding: { shot: "b", camera: null, origin: 1, aspectRatio: 1, clip: null, topology: "constant" },
      },
    ]), null);
    // Two shots of a dissolve keep their full intervals. One that starts before its predecessor is no order.
    const pair: IAutoMovieExportSource.ISegment[] = [[0, 5], [3, 8]].map(([start, end]): IAutoMovieExportSource.ISegment => ({
      start: start!, end: end!, scene: "stage",
      binding: { shot: "s", camera: null, origin: start!, aspectRatio: 1, clip: null, topology: "constant" },
    }));
    assert.deepEqual(probe(0, 8, pair)?.map(({ entryId, output }) => [entryId, ...output]), [
      ["0", 0, clock.seconds(4, rate).value], ["3", clock.seconds(3, rate).value, clock.seconds(7, rate).value],
    ]);
    assert.equal(probe(0, 8, [...pair].reverse()), null);
  }
});

test("tells zero rotations, ambiguous arcs and a nonpositive cubic control", (): void => {
  const rotation: IAutoMovieFilmDeliveryPlan.IBinding = { ...binding, property: "rotation",
    path: ["move", "model", "rig", "rotation"] };
  const channel: IAutoMovieExportSource.IChannel = {
    path: "rotation", source: ["model", "rig"], times: [0, 1], interpolation: "LINEAR",
  };
  for (const [row, kind, written] of [[[0, 0, 0, 0], "binding", []], [[0, 2, 0, 0], "interval", [[[0, 0, 0, 1], [0, 1, 0, 0]]]]] as const) {
    const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [channel],
      sample: (t: number): number[][] => [t ? [...row] : [0, 0, 0, 1]] };
    const result = captureDelivery({ ...span, clip }, [rotation], 4, options);
    assert.ok(result.success);
    assert.deepEqual(result.value.channels.map(({ values }) => values), written);
    assert.deepEqual(result.warnings?.map((item) => [item.kind, item.value]), [[kind, 1]]);
  }
  const calls: string[] = [];
  const scale: IAutoMovieFilmDeliveryPlan.IBinding = { ...binding, property: "scale", path: ["move", "model", "rig", "scale"] };
  const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [{
    ...channel, path: "scale", interpolation: "CUBICSPLINE",
    derivative(t, side): number[] {
      calls.push(String(t) + side);
      return [t ? 3 : 1, 0, 0];
    },
  }], sample: (): number[][] => [[1, 1, 1]] };
  const steep = captureDelivery({ ...span, clip }, [scale], 6, options);
  assert.ok(steep.success);
  assert.deepEqual(steep.value.channels[0]?.values, [[0, 0, 0, 1, 1, 1, 1, 0, 0], [3, 0, 0, 1, 1, 1, 0, 0, 0]]);
  assert.deepEqual(steep.warnings?.map((item) => [item.kind, item.value]), [["interval", 1]]);
  assert.deepEqual(calls, ["0after", "1before"]);
});

test("a cubic turn is measured after its polynomial is divided by its length", (): void => {
  const rotation: IAutoMovieFilmDeliveryPlan.IBinding = { ...binding, property: "rotation",
    path: ["move", "model", "rig", "rotation"] };
  // From rest to a half turn about +Y. The outgoing rate is 1.5 per second, the incoming one zero.
  function capture(end: number[], rate: number, middle?: number[]): ReturnType<typeof captureDelivery> {
    const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [
      { path: "rotation", source: ["model", "rig"], times: [0, 1], interpolation: "CUBICSPLINE",
        derivative: (t): number[] => [0, t ? 0 : rate, 0, 0] },
      { path: "translation", source: ["model", "rig"], times: [0, 0.5, 1], interpolation: "LINEAR" },
    ], sample: (t: number): number[][] => {
      const v: number = 1 - t;
      const y: number = t * t * (1 + 2 * v) * end[1]! + v * v * t * rate;
      const w: number = v * v * (1 + 2 * t) + t * t * (1 + 2 * v) * end[3]!;
      const length: number = Math.hypot(y, w);
      return [t === 0.5 && middle ? middle : [0, y / length, 0, w / length], [t, 0, 0]];
    } };
    return captureDelivery({ ...span, clip }, [rotation, binding], 40, options);
  }
  const good: ReturnType<typeof captureDelivery> = capture([0, 1, 0, 0], 1.5);
  assert.ok(good.success);
  const channel: IAutoMovieFilmDeliveryPlan.IChannel = good.value.channels[0]!;
  assert.deepEqual(channel.values, [[0, 0, 0, 0, 0, 0, 0, 1, 0, 1.5, 0, 0], [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0]]);
  const content = (value: typeof good.value): IAutoMovieFilmDeliveryPlan.IContent => ({ channels: value.channels, resources: [] });
  const measured = measureDelivery(content(good.value), structuredClone(content(good.value)), [good.value], options, []);
  assert.ok(measured.success && !measured.warnings);
  // The arc between the same knots turns 90 degrees at the half. The curve does not.
  const arc: ReturnType<typeof captureDelivery> = capture([0, 1, 0, 0], 1.5, [0, Math.SQRT1_2, 0, Math.SQRT1_2]);
  assert.ok(arc.success);
  const bent = measureDelivery(content(arc.value), structuredClone(content(arc.value)), [arc.value], options, []);
  assert.ok(bent.success);
  assert.deepEqual([bent.warnings?.[0]?.kind, bent.warnings?.[0]?.value], ["binding", 0.5]);
  // Straight to the opposite quaternion, the curve passes zero.
  const zero: ReturnType<typeof captureDelivery> = capture([0, 0, 0, -1], 0, [0, 0, 0, 1]);
  assert.ok(zero.success && zero.warnings?.length === 1);
  assert.match(zero.warnings[0]!.reason, /passes zero/u);
});

test("a cubic and a step whose knots the file can only round are written, and the declared curve is not contradicted", (): void => {
  // 0.1 has no exact binary32 instant and no exact binary32 value.
  const rate: number = 0.7;
  const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [
    { path: "translation", source: ["model", "rig"], times: [0, 0.1, 1], interpolation: "CUBICSPLINE", derivative: (): number[] => [rate, 0, 0] },
    { path: "scale", source: ["model", "rig"], times: [0, 0.1, 0.5, 1], interpolation: "LINEAR" },
  ], sample: (t: number): number[][] => [[rate * t, 0, 0], [1, 1, 1]] };
  const captured = captureDelivery({ ...span, clip }, [binding, { ...binding, property: "scale", path: ["move", "model", "rig", "scale"] }], 40, options);
  assert.ok(captured.success);
  assert.deepEqual(captured.value.channels[0]?.times, [0, 0.1, 1]);
  assert.deepEqual(captured.warnings?.map(({ kind, value }) => [kind, value]), [["interval", 0.1], ["loss", 0]]);
  const { channels } = captured.value;
  const measured = measureDelivery({ resources: [], channels }, { resources: [], channels: channels.map((channel) => ({ ...channel,
    times: channel.times.map(Math.fround), values: channel.values.map((row) => row.map(Math.fround)) })) }, [captured.value], options, []);
  assert.ok(measured.success && measured.value.type === "accepted");
  assert.deepEqual(measured.warnings?.map(({ kind, value }) => [kind, value]), [["loss", "timing"], ["loss", "timing"]]);
  const evidence = measured.value.outcomes[1]?.evidence[0];
  assert.ok(evidence?.type === "measured");
  // Two values below one each round by at most 2^-25, and a knot moves by less than 2^-27 seconds.
  assert.ok(evidence.maximum > 0 && evidence.maximum <= 2 ** -23);
});

test("a scale of zero on all axes hides a node, and a flattened or mirrored one is written and told", (): void => {
  const scale: IAutoMovieFilmDeliveryPlan.IBinding = { ...binding, property: "scale", path: ["move", "model", "rig", "scale"] };
  const capture = (hidden: number[]): ReturnType<typeof captureDelivery> => captureDelivery({ ...span, clip: {
    id: "move", duration: 1,
    channels: [{ path: "scale", source: ["model", "rig"], times: [0, 0.5, 1], interpolation: "STEP" }],
    sample: (t: number, side): number[][] => [t < 0.5 || (t === 0.5 && side === "before") ? [1, 1, 1] : hidden],
  } }, [scale], 20, options);
  const switched: ReturnType<typeof captureDelivery> = capture([0, 0, 0]);
  assert.ok(switched.success && !switched.warnings);
  assert.deepEqual(switched.value.channels[0]?.values, [[1, 1, 1], [0, 0, 0], [0, 0, 0]]);
  for (const flat of [[0, 1, 1], [-1, -1, -1]]) {
    const result: ReturnType<typeof captureDelivery> = capture(flat);
    assert.ok(result.success && result.warnings?.length === 1);
    assert.deepEqual(result.value.channels[0]?.values, [[1, 1, 1], flat, flat]);
  }
});

test("a spot uses one source, one clock and two distinct scalar destinations", (): void => {
  const prefix = "/extensions/KHR_lights_punctual/lights/0/spot/";
  const source: string[] = ["scene", "set", "light", "lamp"];
  const pointer: IAutoMovieFilmDeliveryPlan.IBinding = { entryId: "move", path: ["move", ...source, "coneAngle"],
    type: "pointer", pointer: `${prefix}outerConeAngle` };
  const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1,
    channels: [{ source, path: "coneAngle", times: [0, 1], interpolation: "LINEAR" }],
    sample: (t: number): number[][] => [[0.5 + 0.25 * t]] };
  const shot: IDeliverySpan = { ...span, clip, scene: { id: "set", name: null, nodes: [], cameras: [], lights: [{
    id: "lamp", type: "spot", intensity: 1, coneAngle: 30, range: 2,
    color: { r: 1, g: 1, b: 1, a: null, hex: null },
    transform: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  }] } };
  function capture(spotPenumbra: number): ReturnType<typeof captureDelivery> {
    return captureDelivery(shot, [pointer], 4, { ...options, target: { ...options.target,
      extensions: ["KHR_lights_punctual", "KHR_animation_pointer"], spotPenumbra } });
  }
  for (const blunt of [0, Number.EPSILON]) {
    const hard: ReturnType<typeof capture> = capture(blunt);
    assert.ok(hard.success && hard.warnings?.length === 1);
    assert.deepEqual(hard.value.channels, []);
  }
  const result: ReturnType<typeof capture> = capture(0.25);
  assert.ok(result.success);
  assert.deepEqual(result.value.channels.map((row) => [row.pointer, row.times, row.values]), [
    [prefix + "outerConeAngle", [0, 1], [[0.5], [0.75]]],
    [prefix + "innerConeAngle", [0, 1], [[0.375], [0.5625]]],
  ]);
});

test("returns the native acquisition refusal and sample count", (): void => {
  const error = deliveryTrackError("revision", "revision", "v2", "v1", "Changed generation", "Reacquire");
  const failed = captureDelivery({ ...span, clip: { ...span.clip!, sample: () => error } }, [binding], 19, options);
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors, [{ ...error, sources: [], segments: ["move"], iterations: [] }]);
  const limited = captureDelivery(span, [binding], 18, options);
  assert.ok(!limited.success);
  assert.equal(limited.errors[0]?.kind, "capacity");
  assert.equal(limited.errors[0]?.value, 19);
});

test("delivers a track that contradicts itself or exceeds its budget with what was observed", (): void => {
  const scale: IAutoMovieFilmDeliveryPlan.IBinding = { ...binding, property: "scale", path: ["move", "model", "rig", "scale"] };
  for (const at of [0.1, 0.5]) {
    const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [
      { source: ["model", "rig"], path: "translation", times: [0, 1], interpolation: "LINEAR" },
      { source: ["model", "rig"], path: "scale", times: [0, at, 1], interpolation: "LINEAR" },
    ], sample: (t: number): number[][] => [[at === 0.1 ? 1 - t + 3 * t : t * t, 0, 0], [1, 1, 1]] };
    const captured = captureDelivery({ ...span, clip }, [binding, scale], 7, options);
    assert.ok(captured.success);
    const content = { resources: [], channels: captured.value.channels };
    const result = measureDelivery(content, { ...content, channels: content.channels.map((channel) =>
      ({ ...channel, times: channel.times.map(Math.fround) })) }, [captured.value],
    { ...options, budgets: [{ ...options.budgets[0]!, maximum: 0 }] }, []);
    assert.ok(result.success && result.value.type === "accepted");
    assert.equal(result.warnings?.[0]?.kind, at === 0.1 ? "loss" : "binding");
    assert.equal(result.warnings?.[0]?.value, at === 0.1 ? Number.EPSILON : at);
    const row = result.value.outcomes[1]?.evidence[0];
    assert.ok(row?.type === "measured");
    assert.equal(row.maximum, at === 0.1 ? Number.EPSILON : 0.25);
    assert.deepEqual(row.witness.slice(0, 4), ["observed-curve", "LINEAR", "local-second", String(at)]);
  }
});

test("compares a packed skin at retained probes across clips of the same document", (): void => {
  const identity: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const captures = ["move", "return"].map((entryId: string, i: number) => {
    const clip: IAutoMovieExportSource.IClip = { id: entryId, duration: 1, channels: [
      { source: ["model", "rig"], path: "translation", times: [0, 1], interpolation: "LINEAR" },
    ], sample: (time: number): number[][] => [[time * (i + 1), 0, 0]] };
    const result = captureDelivery({ ...span, entryId, clip }, [{ ...binding, entryId,
      path: [entryId, ...binding.path.slice(1)] }], 5, options, true);
    assert.ok(result.success);
    return result.value;
  });
  const observations = measureDeliveryInfluences([{
    document: "move", node: 0, joints: [0, 1], positions: Float32Array.of(0, 0, 0),
    inverse: Float32Array.from([...identity, ...identity]),
    source: { joints: ["hips", "spine"], weights: [0.75, 0.25, 0, 0], boneIndices: [0, 1, 0, 0] },
    indices: [Uint8Array.of(0, 0, 0, 0)], weights: [Float32Array.of(1, 0, 0, 0)],
  }], [0, 1].map((i): IAutoMovieFilmDeliveryPlan.IResource => ({
    type: "node", path: ["move", "nodes", String(i)], property: "record", value: i ? "{}" : '{"children":[1]}',
  })), captures);
  assert.deepEqual(observations, [{ type: "measured", metric: "position-m", maximum: 0.5, bound: null,
    witness: ["clip", "return", "second", "1", "at", "vertex", "0"] }]);
});
