import type { IAutoMovieExportOptions } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { captureDelivery } from "./captureDelivery";

test("leaves out an animated property without a row and tells its name", (): void => {
  const property = "opacity" as never;
  const result = captureDelivery({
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
  const result = captureDelivery({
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
