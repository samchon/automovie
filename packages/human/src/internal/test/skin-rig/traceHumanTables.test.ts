import assert from "node:assert/strict";
import { test } from "vitest";

import { traceHumanTables } from "./traceHumanTables";

test("an embedded renamed fit reaches a default through a cyclic barrel", (): void => {
  const sources: Map<string, string> = new Map([
    ["entry.ts", `
      import type { Shape } from "./types";
      import { solve } from "./model";
      export function read(input?: Shape) { return solve(input); }
    `],
    ["model/index.ts", 'export { build as solve } from "./build";'],
    ["model/build.ts", `
      import { dimensions as fallback } from "../numbers";
      export function build(shape = fallback) { return shape; }
    `],
    ["numbers.ts", `
      import "./entry";
      export const dimensions = { renamed: [[1e1, -2.5], [0, 3_000]] as const };
    `],
    ["types.ts", "export type Shape = number[][];"],
    ["detached.ts", "export const copy = [[10, -2.5], [0, 3000]];"],
  ]);
  const trace: ReturnType<typeof traceHumanTables> = traceHumanTables(
    "entry.ts", (id: string): string | undefined => sources.get(id),
    new Map([["original", [[10, -2.5], [0, 3000]]]]),
  );
  assert.deepEqual([...trace.keys()], ["entry.ts", "model/index.ts", "model/build.ts", "numbers.ts"]);
  assert.deepEqual(trace.get("numbers.ts"), {
    path: ["entry.ts", "model/index.ts", "model/build.ts", "numbers.ts"],
    tables: ["original"],
  });
});

test("a changed sign, transposition, comment or quoted row cannot supply the same fit", (): void => {
  const trace: ReturnType<typeof traceHumanTables> = traceHumanTables(
    "candidate.ts",
    (): string => `
      // [[2, -3], [4, 0]]
      const label = "[[2, -3], [4, 0]]";
      const a = [[2, 3], [4, 0]], b = [[2, 4], [-3, 0]], c = [2, -3, 4, 0];
    `,
    new Map([["fit", [[2, -3], [4, 0]]]]),
  );
  assert.deepEqual(trace.get("candidate.ts")!.tables, []);
  assert.throws((): void => {
    traceHumanTables("root.ts", (id: string): string | undefined =>
      id === "root.ts" ? 'export * from "./missing";' : undefined, new Map());
  }, /missing/u);
});
