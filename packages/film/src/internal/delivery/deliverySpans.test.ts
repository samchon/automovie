import type { IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { captureWritten } from "../test/delivery/captureWritten";
import type { IDeliverySpan } from "./IDeliverySpan";
import { deliverySpans } from "./deliverySpans";

const options: Omit<IAutoMovieExportOptions, "revision"> = {
  limits: { captureBytes: 10000, outputBytes: 10000, samples: 19 },
  target: { format: "glb", recipient: "reader", extensions: [], influences: 4 }, required: [], allow: [], budgets: [],
};

test("holds the last encoded frame and captures one exact state for a one-frame clip", (): void => {
  const sides: string[] = [];
  const generation: IAutoMovieExportSource.IGeneration = {
    basis: "right-handed-y-up", metersPerUnit: 1, revision: "v", captureBytes: 0,
    scenes: [], models: [], resources: [], outcomes: [], release(): void {},
    clips: [{ id: "move", duration: 1,
      channels: [{ source: ["model", "rig"], path: "translation", times: [], interpolation: "sampled" }],
      sample(t: number, side: "before" | "at" | "after"): number[][] {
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
  const target: IAutoMovieFilmDeliveryPlan.IBinding = { type: "node", node: 1, property: "translation",
    entryId: "0", path: ["0", "model", "rig", "translation"] };
  const captured: ReturnType<typeof captureWritten> = captureWritten(final, [target], 1, options);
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
