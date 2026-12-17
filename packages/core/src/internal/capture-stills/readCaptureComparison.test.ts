import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureRecord,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import { readCaptureComparison } from "./readCaptureComparison";

test("historical stills carry no implied identities and malformed placement evidence cannot join", (): void => {
  const still: IAutoMovieCaptureCellRecord = {
    index: 0, name: "front", selection: { kind: "whole", parts: [] },
    time: { seconds: 0, frame: 0 }, view: "front", pass: "beauty", label: null,
    sheet: "sheet.png", row: 0, column: 0, success: true,
    file: "front.png", hash: "h", fileSha256: "0".repeat(64),
    backend: "gl", camera: null, repeat: null, resolved: null,
  };
  const part: IAutoMovieInspectionDiagnostics.IPart = {
    path: "set/frame", inputs: { geometry: "wide", producer: null },
  };
  function read(
    model: unknown,
    revision: unknown = "first",
  ): IAutoMovieCaptureRecord.IComparison | null {
    return readCaptureComparison({
      state: "complete",
      files: [],
      revision,
      rows: [{ ...still, inspection: { scope: "set", model } }],
    });
  }
  const historical: IAutoMovieCaptureRecord.IComparison | null =
    readCaptureComparison({ state: "complete", files: [], rows: [still] });
  assert.ok(historical);
  assert.equal(historical.revision, undefined);
  const accepted: IAutoMovieCaptureRecord.IComparison | null =
    read({ pose: "rest", parts: [part] });
  assert.equal(accepted?.revision, "first");
  assert.equal(read(undefined, 5), null);
  for (const model of [
    null, { pose: "rest", parts: [part, part] },
    { pose: "", parts: [part] }, { pose: "rest", lighting: null, parts: [part] },
    { pose: "rest", parts: [{ ...part, path: "" }] },
    { pose: "rest", parts: [{ ...part, inputs: [] }] },
    { pose: "rest", parts: [{ ...part, inputs: { geometry: 4 } }] },
    { pose: "rest", parts: [{ ...part, inputs: { geometry: "" } }] },
  ])
    assert.equal(read(model), null);
});
