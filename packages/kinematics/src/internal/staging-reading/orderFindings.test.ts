import assert from "node:assert/strict";
import { test } from "vitest";

import type { IReadingFinding } from "./IReadingFinding";
import type { ReadingPath } from "./ReadingPath";
import { orderFindings } from "./orderFindings";

const found = (segments: ReadingPath, reason: string = "wrong"): IReadingFinding => ({
  domain: "compiler", producer: "test", kind: "range", severity: "error", path: "", segments, sources: [], iterations: [],
  value: null, expected: "", reason, fix: "",
});

test("findings follow the staging, and the fields of one entry as they were met", (): void => {
  const places: readonly ReadingPath[] = [
    ["statements", 1, "when"], ["statements", 10], ["statements", 1, "aim"], ["statements", 1], ["bodies", 2], ["statements", 1, "when", "at"], ["statements", 0, "aim"],
  ];
  assert.deepEqual(orderFindings(places.map((place) => found(place))).map(({ segments }) => segments), [
    ["bodies", 2], ["statements", 0, "aim"], ["statements", 1], ["statements", 1, "when"], ["statements", 1, "when", "at"], ["statements", 1, "aim"], ["statements", 10],
  ]);
});

test("what all passes find is told once", (): void => {
  const one: IReadingFinding = found(["statements", 1]);
  assert.deepEqual(orderFindings([one, { ...one }, found(["statements", 1], "other")]).map(({ reason }) => reason), ["wrong", "other"]);
});
