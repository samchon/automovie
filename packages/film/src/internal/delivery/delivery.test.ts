import type { IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { DeliveryPlan } from "./DeliveryPlan";
import type { IDeliverySpan } from "./IDeliverySpan";
import { captureDelivery } from "./captureDelivery";
import { deliverySpans } from "./deliverySpans";
import { measureDelivery } from "./measureDelivery";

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
  const capture: ReturnType<typeof captureDelivery> = captureDelivery(span, [binding], 19, 10000, options);
  assert.ok(capture.success);
  assert.equal(capture.value.samples, 19);
  assert.deepEqual(capture.value.channels[0]?.times, [0, 0.25, 0.5, 0.75, 1]);
  assert.equal(captureDelivery(span, [binding], 18, 10000, options).success, false);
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
  const capture: ReturnType<typeof captureDelivery> = captureDelivery(span, [binding], 19, 10000, options);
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
  assert.equal(captureDelivery({ ...span, clip }, [binding], 7, 10000, options).success, true);
  assert.equal(captureDelivery({ ...span, clip: { ...clip, sample: (t: number): number[][] =>
    [[t >= 0.5 ? 1 : 0, 0, 0]] } }, [binding], 7, 10000, options).success, false);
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
  const captured: ReturnType<typeof captureDelivery> = captureDelivery(final, [target], 1, 10000, { ...options, budgets: [] });
  assert.ok(captured.success);
  assert.deepEqual(sides, ["at"]);
  assert.deepEqual(captured.value.channels, [{ ...target, times: [0], values: [[23 / 24, 0, 0]], interpolation: "STEP" }]);
  assert.deepEqual(captured.value.segment.probes, [{ second: 23 / 24, channels: [target.path] }]);
});

test("rejects zero rotations, ambiguous arcs and a nonpositive cubic control", (): void => {
  const rotation: IAutoMovieFilmDeliveryPlan.IBinding = { ...binding, property: "rotation",
    path: ["move", "model", "rig", "rotation"] };
  const channel: IAutoMovieExportSource.IChannel = {
    path: "rotation", source: ["model", "rig"], times: [0, 1], interpolation: "LINEAR",
  };
  for (const row of [[0, 0, 0, 0], [0, 2, 0, 0]]) {
    const clip: IAutoMovieExportSource.IClip = { id: "move", duration: 1, channels: [channel],
      sample: (t: number): number[][] => [t ? row : [0, 0, 0, 1]] };
    assert.equal(captureDelivery({ ...span, clip }, [rotation], 4, 10000, options).success, false);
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
  assert.equal(captureDelivery({ ...span, clip }, [scale], 6, 10000, options).success, false);
  assert.deepEqual(calls, ["0after", "1before"]);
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
    return captureDelivery(shot, [pointer], 4, 10000, { ...options, target: { ...options.target,
      extensions: ["KHR_lights_punctual", "KHR_animation_pointer"], spotPenumbra } });
  }
  assert.equal(capture(0).success, false);
  assert.equal(capture(Number.EPSILON).success, false);
  const result: ReturnType<typeof capture> = capture(0.25);
  assert.ok(result.success);
  assert.deepEqual(result.value.channels.map((row) => [row.pointer, row.times, row.values]), [
    [prefix + "outerConeAngle", [0, 1], [[0.5], [0.75]]],
    [prefix + "innerConeAngle", [0, 1], [[0.375], [0.5625]]],
  ]);
});
