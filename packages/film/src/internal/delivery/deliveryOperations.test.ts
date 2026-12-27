import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportModel,
  IAutoMovieExportOutcome,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { deliveryOperations } from "./deliveryOperations";

const POSITIONS: Float32Array = Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);

const RESOURCE: IAutoMovieFilmDeliveryPlan.IResource = {
  type: "geometry", path: ["move", "body"], property: "attributes/POSITION", value: POSITIONS,
};

const BINDING: IAutoMovieFilmDeliveryPlan.IBinding = {
  type: "node", node: 1, property: "translation", entryId: "move", path: ["move", "model", "rig", "translation"],
};

/** What the source told before the plan. */
const PRIOR: IAutoMovieExportOutcome = {
  source: ["model", "box"], feature: "material", status: "preserved", destination: null,
  evidence: [{ type: "measured", metric: "linear-rgb", maximum: 0, bound: 0, witness: ["box"] }],
};

const CLIP: IAutoMovieExportSource.IClip = {
  id: "move", duration: 1,
  channels: [{ source: ["model", "rig"], path: "translation", times: [0, 1], interpolation: "LINEAR" }],
  sample: (time: number): number[][] => [[time, 0, 0]],
};

const REQUEST: IAutoMovieExportModel = {
  type: "model", model: "box", revision: "v",
  evaluation: { type: "clips", clips: [{ id: "move", start: 0, end: 1 }] },
  limits: { captureBytes: 1000, outputBytes: 1000, samples: 20 },
  target: { format: "glb", recipient: "reader", extensions: [], influences: 4 },
  required: [], budgets: [], allow: [],
};

type Change = Partial<Omit<IAutoMovieFilmDeliveryGeneration, "type" | "generation" | "request">> & {
  generation?: Partial<IAutoMovieExportSource.IGeneration>;
  request?: Partial<IAutoMovieExportModel>;
};

/** One box that slides by a metre in a second, with what differs from it. */
function slide(change: Change = {}): IAutoMovieFilmDeliveryGeneration {
  const generation = {
    basis: "right-handed-y-up", metersPerUnit: 1, revision: "v", captureBytes: 10,
    scenes: [], models: [{ id: "box" }], resources: [], outcomes: [PRIOR], clips: [CLIP],
    production: null, release(): void {},
    ...change.generation,
  } as unknown as IAutoMovieExportSource.IGeneration;
  return {
    type: "generation", bindings: [BINDING], resources: [RESOURCE],
    ...change,
    generation,
    request: { ...REQUEST, ...change.request },
  };
}

function plan(change?: Change): ReturnType<IAutoMovieCompilerFilm["planDelivery"]> {
  return deliveryOperations(new AutoMovieFilmFrameClock()).planDelivery(slide(change));
}

test("a clip and its mesh are planned with what the source told, and no array is copied", (): void => {
  const planned: ReturnType<typeof plan> = plan();
  assert.ok(planned.success && !planned.warnings);
  const { outcomes, influences, expected, segments } = planned.value;
  assert.equal(outcomes[0], PRIOR);
  assert.deepEqual(outcomes.slice(1).map(({ feature, status }) => [feature, status]),
    [["geometry", "preserved"], ["timing", "preserved"], ["animation", "preserved"]]);
  assert.deepEqual(influences, []);
  assert.equal(expected.resources[0]!.value, POSITIONS);
  assert.deepEqual(expected.channels, [{ ...BINDING, times: [0, 1], values: [[0, 0, 0], [1, 0, 0]], interpolation: "LINEAR" }]);
  assert.deepEqual(segments.map(({ entryId, output, source, origin }) => [entryId, output, source, origin]),
    [["move", [0, 1], null, 0]]);
});

test("a request that does not fit its generation is refused by the part that does not fit", (): void => {
  for (const [change, kind, segments, value] of [
    [{ request: { limits: { ...REQUEST.limits, outputBytes: 0 } } }, "capacity", ["limits"], null],
    [{ generation: { revision: "w" } }, "revision", ["revision"], "w"],
    [{ generation: { captureBytes: 1001 } }, "capacity", ["limits.captureBytes"], 1001],
    [{ generation: { clips: [] } }, "interval", ["evaluation"], null],
    [{ resources: [RESOURCE, { ...RESOURCE, path: ["other", "body"] }] }, "binding", ["resources", 1], null],
    [{ bindings: [BINDING, BINDING] }, "binding", ["delivery"], null],
    [{ bindings: [], resources: [] }, "binding", ["delivery"], null],
  ] as const) {
    const refused: ReturnType<typeof plan> = plan(change);
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.deepEqual(refused.errors.map((error) => [error.kind, error.segments, error.value]), [[kind, segments, value]]);
  }
});

test("a writer packs what is observed, and nothing is observed for a request that does not fit", (): void => {
  const { captureDelivery } = deliveryOperations(new AutoMovieFilmFrameClock());
  let reads: number = 0;
  const clip: IAutoMovieExportSource.IClip = { ...CLIP, sample: (time: number): number[][] => {
    ++reads;
    return [[time, 0, 0]];
  } };
  const channel: IAutoMovieFilmDeliveryPlan.IChannel = { ...BINDING, interpolation: "STEP", times: [7], values: [[8]] };
  const writer: IAutoMovieFilmDeliveryCapture.IWriter = {
    prepareTrack: () => (value): Float64Array => Float64Array.from(value, (x: number): number => 2 * x),
    packTrack: ({ keys }) => ({ type: "packed", channels: [channel], keys }),
  };
  const captured = captureDelivery(slide({ generation: { clips: [clip] } }), writer);
  assert.ok(captured.success && !captured.warnings);
  const [take, ...others] = captured.value.takes;
  assert.ok(take && !others.length);
  assert.deepEqual(take.tracks, [{
    law: { path: "translation", source: ["model", "rig"], interpolation: "LINEAR", times: [0, 1] },
    metric: "position-m", measure: "distance", channels: [channel],
  }]);
  assert.deepEqual([take.prefix, take.snapshot, take.start], [["clip", "move"], false, 0]);
  // Each end is read at its instant and from inside.
  assert.deepEqual(take.instants, [0, 0, 1, 1]);
  assert.deepEqual(take.rows.map(([row]) => [...row!]), [[0, 0, 0], [0, 0, 0], [2, 0, 0], [2, 0, 0]]);
  assert.equal(reads, 4);
  const unfit = captureDelivery(slide({ generation: { clips: [clip] }, bindings: [BINDING, BINDING] }), writer);
  assert.ok(!unfit.success);
  assert.deepEqual([unfit.value, unfit.errors.map(({ kind }) => kind), reads], [null, ["binding"], 4]);
});

test("a delivery whose writer binds no channel is captured at rest", (): void => {
  const { captureDelivery } = deliveryOperations(new AutoMovieFilmFrameClock());
  const captured = captureDelivery(slide({ bindings: [], resources: [] }), {
    prepareTrack: (): never => assert.fail("No channel has a destination."),
    packTrack: (): never => assert.fail("No channel has a destination."),
  });
  assert.ok(captured.success && !captured.warnings);
  assert.deepEqual(captured.value.takes.map(({ prefix, tracks }) => [prefix, tracks]), [[["clip", "move"], []]]);
});

test("a capture that runs out of samples or fails still ends in a finding", (): void => {
  const short: ReturnType<typeof plan> = plan({ request: { limits: { ...REQUEST.limits, samples: 1 } } });
  assert.ok(!short.success);
  // What the source told before stays known.
  assert.deepEqual(short.value, [PRIOR]);
  assert.deepEqual(short.errors.map(({ kind, value }) => [kind, value]), [["capacity", 2]]);
  const broken: ReturnType<typeof plan> = plan({ generation: { clips: [{ ...CLIP, sample(): never {
    throw new Error("The rig is gone.");
  } }] } });
  assert.ok(!broken.success);
  assert.deepEqual(broken.errors.map(({ reason }) => reason), ["The rig is gone."]);
});
