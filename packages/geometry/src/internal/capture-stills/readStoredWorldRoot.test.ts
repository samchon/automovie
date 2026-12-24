import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCaptureRecord } from "@automovie/interface";

import { isPositiveNumber } from "./isPositiveNumber";
import { isSha256Digest } from "./isSha256Digest";
import { readStoredWorldRoot } from "./readStoredWorldRoot";
import { readStoredWorldRootCue } from "./readStoredWorldRootCue";
import { readStoredWorldRootSource } from "./readStoredWorldRootSource";

const SHA: string = "a".repeat(64);
const SOURCE = { role: "hero", entity: "ana", rootPath: "/root", worldFrameSha256: SHA, manifestSha256: SHA };
const CUE = {
  id: "c",
  shot: "s",
  entry: 0,
  bodies: ["ana", "cup"],
  kind: "begin",
  shotTime: 1,
  globalTime: 3,
};
const COMPARISON = { rows: [] } as unknown as IAutoMovieCaptureRecord.IComparison;
const RECORD = { subject: { name: "film", fps: 24, durationSeconds: 2 }, files: [] };

describe("isSha256Digest", (): void => {
  test("admits 64 lowercase hex digits only", (): void => {
    assert.deepEqual(
      [SHA, "A".repeat(64), "a".repeat(63), 1].map(isSha256Digest),
      [true, false, false, false],
    );
  });
});

describe("isPositiveNumber", (): void => {
  test("admits numbers above zero only", (): void => {
    assert.deepEqual([1e-300, 0, -1, "1"].map(isPositiveNumber), [true, false, false, false]);
  });
});

describe("readStoredWorldRootSource", (): void => {
  test("copies exactly the source's own fields", (): void => {
    assert.deepEqual(readStoredWorldRootSource({ ...SOURCE, extra: 1 }), SOURCE);
  });

  test("refuses a blank role or entity and a bad digest", (): void => {
    for (const broken of [{ role: "" }, { entity: " " }, { rootPath: 1 }, { manifestSha256: "x" }])
      assert.equal(readStoredWorldRootSource({ ...SOURCE, ...broken }), null);
  });
});

describe("readStoredWorldRootCue", (): void => {
  test("copies exactly the cue's own fields", (): void => {
    assert.deepEqual(readStoredWorldRootCue({ ...CUE, point: null }), CUE);
    assert.equal(readStoredWorldRootCue({ ...CUE, kind: "impact" })?.kind, "impact");
  });

  test("refuses each broken field", (): void => {
    for (const broken of [
      { id: "" },
      { entry: 0.5 },
      { entry: -1 },
      { bodies: null },
      { bodies: ["ana", 1] },
      { kind: " " },
      { shotTime: -1 },
      { globalTime: -0.1 },
    ])
      assert.equal(readStoredWorldRootCue({ ...CUE, ...broken }), null, JSON.stringify(broken));
  });
});

describe("readStoredWorldRoot", (): void => {
  test("admits a subject with its optional source and cue", (): void => {
    assert.deepEqual(readStoredWorldRoot(RECORD, COMPARISON), {
      subject: "film",
      fps: 24,
      durationSeconds: 2,
      rows: COMPARISON.rows,
      files: RECORD.files,
    });
    const full = readStoredWorldRoot(
      { ...RECORD, section: { worldRoot: SOURCE }, playedCue: CUE, video: null },
      COMPARISON,
    );
    assert.deepEqual(full?.source, SOURCE);
    assert.equal(full?.cue?.id, "c");
  });

  test("refuses a stated but broken source or cue, a video or a bad subject", (): void => {
    for (const broken of [
      { section: { worldRoot: { ...SOURCE, role: "" } } },
      { playedCue: { ...CUE, kind: "" } },
      { video: "film.mp4" },
      { files: {} },
      { subject: { name: "film", fps: 0, durationSeconds: 2 } },
      { subject: null },
    ])
      assert.equal(readStoredWorldRoot({ ...RECORD, ...broken }, COMPARISON), null, JSON.stringify(broken));
  });
});
