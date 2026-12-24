import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { orderFindings } from "./orderFindings";

const found = (segments: Reading.ReadingPath, reason: string = "wrong"): Reading.IReadingFinding => ({
  domain: "compiler", producer: "test", kind: "range", severity: "error", path: "", segments, sources: [], iterations: [],
  value: null, expected: "", reason, fix: "",
});

const FIRST: readonly string[] = ["bodies", "statements"];

test("findings follow the declaration, and what it lacks comes last as it was met", (): void => {
  const one = { when: { at: 0 }, aim: 0 };
  const declared: object = { end: 0, statements: [one, one], bodies: [] };
  const places: readonly Reading.ReadingPath[] = [
    ["end"], ["statements", 1, "rank"], ["statements", 1, "aim"], ["statements", 10], ["statements", 1, "when"], ["statements", 1], ["bodies", 2],
    ["statements", 1, "when", "at"], ["statements", 1, "id"], ["statements", 0, "aim"],
  ];
  assert.deepEqual(orderFindings(places.map((place) => found(place)), declared, FIRST).map(({ segments }) => segments), [
    ["bodies", 2], ["statements", 0, "aim"], ["statements", 1], ["statements", 1, "when"], ["statements", 1, "when", "at"], ["statements", 1, "aim"],
    ["statements", 1, "rank"], ["statements", 1, "id"], ["statements", 10], ["end"],
  ]);
});

test("the order does not depend on which finding came first", (): void => {
  const declared: object = { rows: [{ at: 0, most: 0 }, { at: 360, most: 181 }] };
  const places: readonly Reading.ReadingPath[] = [["rows", 0, "most"], ["rows", 1, "at"], ["rows", 1, "most"]];
  for (const order of [[0, 1, 2], [2, 1, 0], [1, 0, 2], [2, 0, 1]])
    assert.deepEqual(orderFindings(order.map((index) => found(places[index]!)), declared, []).map(({ segments }) => segments), places);
});

test("what all passes find is told once", (): void => {
  const one: Reading.IReadingFinding = found(["statements", 1]);
  assert.deepEqual(orderFindings([one, { ...one }, found(["statements", 1], "other")], {}, FIRST).map(({ reason }) => reason), ["wrong", "other"]);
});
