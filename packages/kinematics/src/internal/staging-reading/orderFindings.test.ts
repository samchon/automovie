import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { orderFindings } from "./orderFindings";

const found = (segments: AutoMovieGeometryRigReadingOperations.ReadingPath, reason: string = "wrong"): AutoMovieGeometryRigReadingOperations.IReadingFinding => ({
  domain: "compiler", producer: "test", kind: "range", severity: "error", path: "", segments, sources: [], iterations: [],
  value: null, expected: "", reason, fix: "",
});

const FIRST: readonly string[] = ["bodies", "statements"];

test("findings follow the declaration, and what it lacks comes last as it was met", (): void => {
  const one = { when: { at: 0 }, aim: 0 };
  const declared: object = { end: 0, statements: [one, one], bodies: [] };
  const places: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] = [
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
  const places: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] = [["rows", 0, "most"], ["rows", 1, "at"], ["rows", 1, "most"]];
  for (const order of [[0, 1, 2], [2, 1, 0], [1, 0, 2], [2, 0, 1]])
    assert.deepEqual(orderFindings(order.map((index) => found(places[index]!)), declared, []).map(({ segments }) => segments), places);
});

test("what all passes find is told once", (): void => {
  const one: AutoMovieGeometryRigReadingOperations.IReadingFinding = found(["statements", 1]);
  assert.deepEqual(orderFindings([one, { ...one }, found(["statements", 1], "other")], {}, FIRST).map(({ reason }) => reason), ["wrong", "other"]);
});

test("RD13: orderFindings caches field order per object instead of calling Object.keys per finding", (): void => {
  let innerOwnKeys: number = 0;
  let rootOwnKeys: number = 0;
  const rawRow: Record<string, number> = { alpha: 1, beta: 2, gamma: 3, delta: 4 };
  const row: object = new Proxy(rawRow, {
    ownKeys(target) {
      ++innerOwnKeys;
      return Reflect.ownKeys(target);
    },
  });
  const rawDeclared: Record<string, unknown> = { end: 0, statements: [row], bodies: [] };
  const declared: object = new Proxy(rawDeclared, {
    ownKeys(target) {
      ++rootOwnKeys;
      return Reflect.ownKeys(target);
    },
  });
  const keys: readonly string[] = ["delta", "gamma", "beta", "alpha"];
  const findings: readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[] = Array.from({ length: 32 }, (_, i) =>
    found(["statements", 0, keys[i % keys.length]!], `r${i}`),
  );
  const ordered = orderFindings(findings, declared, FIRST);
  assert.equal(ordered.length, 32);
  assert.deepEqual(
    ordered.slice(0, 8).map(({ segments }) => segments[2]),
    Array(8).fill("alpha"),
  );
  assert.deepEqual(
    ordered.slice(24, 32).map(({ segments }) => segments[2]),
    Array(8).fill("delta"),
  );
  assert.equal(rootOwnKeys, 1);
  assert.equal(innerOwnKeys, 1);
});
