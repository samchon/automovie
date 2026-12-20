import type { IAutoMovieExportOptions, IAutoMovieExportSource, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DeliveryPlan } from "./DeliveryPlan";
import type { IDeliverySpan } from "./IDeliverySpan";
import { captureDelivery } from "./captureDelivery";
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
  assert.equal(result.value.outcomes[0]?.status, "approximated");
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
