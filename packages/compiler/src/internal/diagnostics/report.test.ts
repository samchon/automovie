import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionDefinition,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createDatabase, type IDatabase } from "../database";
import { program } from "../test/program";

test("report the current authored field for a shared relative finding", (): void => {
  const db: IDatabase = createDatabase();
  let calls: number = 0;
  const refusal = db.register<string, never, "range", "content">({
    keying: "content", name: "constraint",
    execute() {
      ++calls;
      return { success: false, value: null, errors: [{
        kind: "range", severity: "error", domain: "compiler", producer: "constraint",
        path: "", sources: [], segments: ["name"], iterations: [], value: null,
        expected: "A longer label", reason: "Too short", fix: "Lengthen this label.",
      }] };
    },
  });
  for (const name of ["x", "y"]) {
    db.submit("", [program("same", name)]);
    const result = db.bind("", [])({ selection: { target: "program", id: "same" } },
      (ctx) => refusal(ctx, { type: "content", input: "short" }));
    assert.ok(!result.success);
    assert.equal(result.errors[0].value, name);
  }
  assert.equal(calls, 1);
});

test("reused warnings and causes follow the active call, reference and iteration", () => {
  const db: IDatabase = createDatabase();
  const warn: IAutoMovieCompilerRegistry.IRelative<"range"> = {
    kind: "range", severity: "warning", domain: "compiler", producer: "toy",
    path: "", sources: [], segments: ["outputs", 10], iterations: [], value: 10,
    expected: "A selected output", reason: "Output omitted", fix: "Select the output.",
  };
  let runs: number = 0;
  const call = db.register<string, string[], "range", "content">({
    keying: "content", name: "toy",
    execute() {
      ++runs;
      return { success: true, value: ["event", "event"], warnings: [warn, {
        ...warn, segments: ["outputs", 2], causes: [{
          ...warn, via: [{ segments: ["commands", 0, "definition"], iteration: 4 }],
        }],
      }] };
    },
  });
  const outer: IAutoMovieMotionDefinition = { ...program("outer"), commands: [{
    type: "call", id: "through", location: { file: "call", line: 2, column: 1 },
    definition: { type: "reference", target: "program", id: "target", location: { file: "use", line: 3, column: 1 } },
    bindings: [],
  }] };
  for (const line of [5, 8, 9]) {
    db.submit("", [outer, program("target", "same", line)]);
    const result = db.bind("", [])({
      selection: { target: "program", id: "outer" }, segments: ["a/b"], iterations: [line],
    }, (ctx) => call(ctx, { type: "content", input: "" }));
    assert.deepEqual(result.value, ["event", "event"]);
    const first: IAutoMovieCompilerFinding = result.warnings![0];
    assert.equal(first.path, '$["a/b"].outputs[2]');
    const nested: IAutoMovieCompilerFinding = first.causes![0];
    assert.deepEqual(nested.iterations, [line, 4]);
    assert.deepEqual(nested.sources.map((source) => source.line), [1, 2, 3, line]);
    assert.equal(result.warnings!.length, 2);
    if (line === 8) db.store.enabled = false;
  }
  assert.equal(runs, 2);
});
