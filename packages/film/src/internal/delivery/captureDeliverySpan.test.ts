import type { IAutoMovieExportError, IAutoMovieExportOptions, IAutoMovieFilmDeliveryCapture } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { captureWritten } from "../test/delivery/captureWritten";
import { captureDeliverySpan } from "./captureDeliverySpan";
import { deliveryTrackError } from "./deliveryTrackError";

test("leaves out an animated property without a row and tells its name", (): void => {
  const property = "opacity" as never;
  const result = captureWritten({
    entryId: "flag", localStart: 0, localEnd: 1, origin: 0, output: [0, 1], source: null,
    clip: {
      id: "flag", duration: 1, sample: () => [[1]],
      channels: [{ source: ["model", "flag"], path: property, interpolation: "LINEAR", times: [0, 1] }],
    },
  }, [{ type: "node", node: 0, property, entryId: "flag", path: ["flag", "model", "flag", "opacity"] }], 100, {
    budgets: [], limits: { samples: 100, captureBytes: 1e6, outputBytes: 1e6 },
  } as unknown as Omit<IAutoMovieExportOptions, "revision">);
  assert.ok(result.success);
  assert.deepEqual(result.value.channels, []);
  assert.equal(result.warnings?.length, 1);
  assert.match(result.warnings[0]!.reason, /"opacity"/u);
});

test("a channel without a value at one instant is left out, and the others are written without a second read", (): void => {
  const reads: string[] = [];
  const channel = (path: "translation" | "rotation") => ({ source: ["model", "flag"], path, interpolation: "LINEAR" as const, times: [0, 1] });
  const binding = (property: "translation" | "rotation") =>
    ({ type: "node" as const, node: 0, property, entryId: "flag", path: ["flag", "model", "flag", property] });
  const result = captureWritten({
    entryId: "flag", localStart: 0, localEnd: 1, origin: 0, output: [0, 1], source: null,
    clip: {
      id: "flag", duration: 1, channels: [channel("rotation"), channel("translation"), channel("translation")],
      sample: (t: number, side: "before" | "at" | "after") => {
        reads.push(`${t}${side}`);
        return [[0, 0, 0, 1 - t], [t, 0, 0], [5, 5, 5]];
      },
    },
  }, [binding("rotation"), binding("translation"), binding("translation")], 4, {
    budgets: [], target: { extensions: [] }, limits: { samples: 4, captureBytes: 1e6, outputBytes: 1e6 },
  } as unknown as Omit<IAutoMovieExportOptions, "revision">);
  assert.ok(result.success);
  assert.deepEqual(result.value.channels.map(({ path, values }) => [path.at(-1), values]), [["translation", [[0, 0, 0], [1, 0, 0]]]]);
  assert.deepEqual(result.warnings?.map(({ segments, kind }) => [segments.at(-1), kind]),
    [["translation", "binding"], ["rotation", "binding"]]);
  assert.deepEqual(reads, ["0at", "0after", "1at", "1before"]);
  assert.equal(result.value.samples, 4);
});

/** Capture a slide and a stretch, where a writer of its own answers for the slide. */
function captureWith(packing: (props: IAutoMovieFilmDeliveryCapture.IPackProps) => IAutoMovieFilmDeliveryCapture.Packing) {
  const channel = (path: "translation" | "scale") => ({ source: ["model", "flag"], path, interpolation: "LINEAR" as const, times: [0, 1] });
  const binding = (property: "translation" | "scale") =>
    ({ type: "node" as const, node: 0, property, entryId: "flag", path: ["flag", "model", "flag", property] });
  const written = ({ binding: to, keys, read }: IAutoMovieFilmDeliveryCapture.IPackProps): IAutoMovieFilmDeliveryCapture.Packing => ({
    type: "packed", keys,
    channels: [{ ...to, interpolation: "LINEAR", times: [...keys], values: keys.map((key) => [...read(key)]) }],
  });
  return captureDeliverySpan({
    span: {
      entryId: "flag", localStart: 0, localEnd: 1, origin: 0, output: [0, 1], source: null,
      clip: { id: "flag", duration: 1, channels: [channel("translation"), channel("scale")], sample: (t: number) => [[t, 0, 0], [1, 1, 1]] },
    },
    bindings: [binding("translation"), binding("scale")],
    options: { budgets: [], limits: { samples: 9, captureBytes: 1, outputBytes: 1 } } as unknown as Omit<IAutoMovieExportOptions, "revision">,
    remaining: 9,
    writer: {
      prepareTrack: () => (value) => Float64Array.from(value),
      packTrack: (props) => (props.channel.path === "translation" ? packing(props) : written(props)),
    },
  });
}

const FINDING = (kind: IAutoMovieExportError["kind"]): IAutoMovieExportError =>
  deliveryTrackError(kind, "slide", 1, "A slide", "It does not fit.", "Change it.");

test("what a writer cannot hold leaves out its channel alone, told once with its address", (): void => {
  const result = captureWith(({ tell }) => {
    tell(FINDING("loss"));
    tell(FINDING("loss"));
    return { type: "loss", finding: FINDING("binding") };
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.take.tracks.map(({ law, metric, measure }) => [law.path, metric, measure]), [["scale", "scale", "component"]]);
  assert.deepEqual(result.warnings?.map(({ kind, segments }) => [kind, segments]), [
    ["loss", ["flag", "model", "flag", "translation"]], ["binding", ["flag", "model", "flag", "translation"]],
  ]);
});

test("a read that ended the capture ends it for the writer too, and any other leaves the take at rest", (): void => {
  for (const kind of ["capacity", "revision", "cancelled"] as const) {
    const ended = captureWith(() => ({ type: "unread", finding: FINDING(kind) }));
    assert.ok(!ended.success);
    assert.deepEqual(ended.errors.map((error) => error.kind), [kind]);
  }
  const rest = captureWith(() => ({ type: "unread", finding: FINDING("binding") }));
  assert.ok(rest.success);
  assert.deepEqual([rest.value.take.tracks, rest.value.take.rows], [[], []]);
  assert.deepEqual(rest.warnings?.map(({ kind }) => kind), ["binding"]);
});
