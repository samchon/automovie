import type {
  IAutoMovieCompilerFilm,
  IAutoMovieExportModel,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "../../operations/AutoMovieFilmFrameClock";
import { PLAIN_WRITER } from "../test/delivery/PLAIN_WRITER";
import { deliveryOperations } from "./deliveryOperations";
import { deliveryTrackError } from "./deliveryTrackError";

const BINDING: IAutoMovieFilmDeliveryPlan.IBinding = {
  type: "node", node: 1, property: "translation", entryId: "move", path: ["move", "model", "rig", "translation"],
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
    scenes: [], models: [{ id: "box" }], resources: [], outcomes: [], clips: [CLIP],
    production: null, release(): void {},
    ...change.generation,
  } as unknown as IAutoMovieExportSource.IGeneration;
  return {
    type: "generation", bindings: [BINDING],
    ...change,
    generation,
    request: { ...REQUEST, ...change.request },
  };
}

function capture(change?: Change): ReturnType<NonNullable<IAutoMovieCompilerFilm["captureDelivery"]>> {
  return deliveryOperations(new AutoMovieFilmFrameClock()).captureDelivery(slide(change), PLAIN_WRITER);
}

test("a clip is captured with the span it plays and the keys that its writer packed", (): void => {
  const captured: ReturnType<typeof capture> = capture();
  assert.ok(captured.success && !captured.warnings);
  assert.deepEqual(captured.value.takes.flatMap(({ tracks }) => tracks.flatMap(({ channels }) => channels)),
    [{ ...BINDING, times: [0, 1], values: [[0, 0, 0], [1, 0, 0]], interpolation: "LINEAR" }]);
  assert.deepEqual(captured.value.takes.map(({ segment: { entryId, output, source, origin } }) => [entryId, output, source, origin]),
    [["move", [0, 1], null, 0]]);
});

test("a study of the skin observes the middle of each interval, in every clip of its document alone", (): void => {
  const clips: IAutoMovieExportSource.IClip[] = [CLIP, { ...CLIP, id: "return", channels: [
    { source: ["model", "rig"], path: "translation", times: [0, 0.5, 1], interpolation: "LINEAR" },
  ] }];
  const evaluation = { type: "clips" as const, clips: clips.map(({ id }) => ({ id, start: 0, end: 1 })) };
  const bindings: IAutoMovieFilmDeliveryPlan.IBinding[] = [BINDING,
    { ...BINDING, entryId: "return", path: ["return", "model", "rig", "translation"] }];
  for (const [document, middles] of [["move", [[0.5], [0.25, 0.75]]], ["other", [[], []]]] as const) {
    const captured: ReturnType<typeof capture> = capture({
      generation: { clips }, request: { evaluation }, bindings,
      influences: [{ document }] as unknown as IAutoMovieFilmDeliveryGeneration["influences"],
    });
    assert.ok(captured.success && !captured.warnings);
    assert.deepEqual(captured.value.takes.map(({ instants }, i) => instants.filter((time) => ![0, 1, i ? 0.5 : 0].includes(time))), middles);
  }
});

test("a request that does not fit its generation is refused by the part that does not fit", (): void => {
  for (const [change, kind, segments, value] of [
    [{ request: { limits: { ...REQUEST.limits, outputBytes: 0 } } }, "capacity", ["limits"], null],
    [{ generation: { revision: "w" } }, "revision", ["revision"], "w"],
    [{ generation: { captureBytes: 1001 } }, "capacity", ["limits.captureBytes"], 1001],
    [{ generation: { clips: [] } }, "interval", ["evaluation"], null],
    [{ bindings: [BINDING, BINDING] }, "binding", ["delivery"], null],
  ] as const) {
    const refused: ReturnType<typeof capture> = capture(change);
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
  const captured = captureDelivery(slide({ bindings: [] }), {
    prepareTrack: (): never => assert.fail("No channel has a destination."),
    packTrack: (): never => assert.fail("No channel has a destination."),
  });
  assert.ok(captured.success && !captured.warnings);
  assert.deepEqual(captured.value.takes.map(({ prefix, tracks }) => [prefix, tracks]), [[["clip", "move"], []]]);
});

test("a capture that runs out of samples or fails still ends in a finding", (): void => {
  const short: ReturnType<typeof capture> = capture({ request: { limits: { ...REQUEST.limits, samples: 1 } } });
  assert.ok(!short.success);
  assert.equal(short.value, null);
  assert.deepEqual(short.errors.map(({ kind, value }) => [kind, value]), [["capacity", 2]]);
  const broken: ReturnType<typeof capture> = capture({ generation: { clips: [{ ...CLIP, sample(): never {
    throw new Error("The rig is gone.");
  } }] } });
  assert.ok(!broken.success);
  assert.deepEqual(broken.errors.map(({ reason }) => reason), ["The rig is gone."]);
});

test("STEP capture owns each trimmed opening and charges four vector reads per span", () => {
  const { captureDelivery } = deliveryOperations(new AutoMovieFilmFrameClock());
  for (const count of [1, 8, 16]) {
    const names = Array.from({ length: count }, (_, i) => "take-" + i);
    const calls: string[] = [];
    const row = new Float64Array(3);
    const clip: IAutoMovieExportSource.IClip = {
      id: "move", duration: count + 1,
      channels: [{ source: ["model", "rig"], path: "scale", interpolation: "STEP",
        times: Array.from({ length: count + 2 }, (_, i) => i) }],
      sample(t, side) {
        calls.push(t + side);
        row.fill(side === "before" ? t - 1 : t);
        return [row];
      },
    };
    const run = (samples: number) => captureDelivery(slide({
      generation: { clips: [clip] },
      request: { limits: { ...REQUEST.limits, samples },
        evaluation: { type: "clips", clips: names.map((name, i) => ({ id: "move", name, start: i + 1, end: i + 2 })) } },
      bindings: names.map((entryId) => ({ type: "node", node: 1, property: "scale", entryId,
        path: [entryId, "model", "rig", "scale"] })),
    }), { ...PLAIN_WRITER, prepareTrack: () => (value) => (value as Float64Array).subarray(0) });
    const expected = names.flatMap((_, i) => [i + 1 + "at", i + 1 + "after", i + 2 + "at", i + 2 + "before"]);
    const taken = run(4 * count);
    assert.ok(taken.success);
    assert.deepEqual(calls, expected);
    row.fill(-1);
    assert.equal(taken.value.takes.length, count);
    for (const [i, take] of taken.value.takes.entries()) {
      assert.deepEqual(take.rows.map((values) => values[0]![0]), [i + 1, i + 1, i + 2, i + 1]);
      assert.deepEqual(take.tracks[0]!.channels[0]!.values[0], [i + 1, i + 1, i + 1]);
    }
    calls.length = 0;
    const short = run(4 * count - 1);
    assert.ok(!short.success);
    assert.deepEqual(short.errors.map(({ kind, value }) => [kind, value]), [["capacity", 4 * count]]);
    assert.deepEqual(calls, expected.slice(0, -1));
  }
});

test("keeps earlier warnings and stops reading the failed clip across named spans", () => {
  const { captureDelivery } = deliveryOperations(new AutoMovieFilmFrameClock());
  for (const failure of ["binding", "revision", "throw"] as const) {
    const calls: string[] = [];
    const clip: IAutoMovieExportSource.IClip = {
      ...CLIP, breaks: [], sample(t, side) {
        calls.push(t + side);
        if (failure === "throw") throw new Error("lost source");
        return deliveryTrackError(failure, "slide", t, "readable", "lost source", "restore");
      },
    };
    const names = ["first", "bad", "again"];
    const result = captureDelivery(slide({
      generation: { clips: [{ ...CLIP, id: "ok", breaks: [] }, clip] },
      request: { evaluation: { type: "clips", clips: names.map((name, i) =>
        ({ id: i ? "move" : "ok", start: 0, end: 1, name })) } },
      bindings: names.map((entryId) => ({ ...BINDING, entryId, path: [entryId, "model", "rig", "translation"] })),
    }), { ...PLAIN_WRITER, prepareTrack(props) {
      props.tell(deliveryTrackError("loss", "slide", 0, "exact", "rounded", "change"));
      return PLAIN_WRITER.prepareTrack(props);
    } });
    assert.deepEqual(calls, ["0at"]);
    const warnings = result.warnings?.map(({ kind, segments }) => [kind, segments[0]]);
    if (failure === "binding") {
      assert.ok(result.success);
      assert.deepEqual(result.value.takes.map((take) => take.tracks.length), [1, 0, 0]);
      assert.deepEqual(warnings, [["loss", "first"], ["loss", "bad"], ["binding", "bad"]]);
    } else {
      assert.ok(!result.success);
      assert.deepEqual(warnings, [["loss", "first"], ["loss", "bad"]]);
      assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]),
        failure === "throw" ? [["binding", ["delivery"]]] : [["revision", ["bad"]]]);
    }
  }
});
