import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionDefinition,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../records/IBinding";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";
import { program } from "../test/program";

test("report the current authored field for a shared relative finding", (): void => {
  const db: IDatabase = createDatabase();
  let calls: number = 0;
  const refusal: ReturnType<typeof db.register<string, never, "range", "content">> =
    db.register<string, never, "range", "content">({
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
    const result: ReturnType<IBinding> = db.bind("", [])({ selection: { target: "program", id: "same" } },
      (ctx) => refusal(ctx, { type: "content", input: "short" }));
    assert.ok(!result.success);
    assert.equal(result.errors[0].value, name);
  }
  assert.equal(calls, 1);
});

test("an explicit reference to a nested declaration includes the target owner chain", (): void => {
  const db: IDatabase = createDatabase();
  const library: IAutoMovieMotionDefinition = { ...program("library", "library", 4), commands: [{
    type: "call", id: "definition", location: program("definition", "call", 5).location,
    definition: program("inner", "inner", 6), bindings: [],
  }] };
  const caller: IAutoMovieMotionDefinition = { ...program("caller"), commands: [{
    type: "call", id: "use", location: program("use", "call", 2).location, bindings: [],
    definition: {
      type: "reference", target: "program", id: "inner", location: program("ref", "ref", 3).location,
      scope: [{ type: "program", id: "library" }, { type: "call", id: "definition" }],
    },
  }] };
  assert.ok(db.submit("", [caller, library]).success);
  const warning: IAutoMovieCompilerRegistry.IRelative<"range"> = {
    domain: "compiler", producer: "check", severity: "warning", kind: "range", path: "",
    sources: [], iterations: [], segments: ["commands", 0, "definition", "name"], value: null,
    expected: "A longer name", reason: "Name too short", fix: "Lengthen the name.",
  };
  const result: ReturnType<IBinding> = db.bind("", [])({ selection: { target: "program", id: "caller" } },
    () => ({ success: true, value: 1, warnings: [warning] }));
  assert.deepEqual(result.warnings![0].sources.map((location) => location.line), [1, 2, 3, 4, 5, 6]);
  assert.equal(result.warnings![0].value, "inner");
  const extra = { ...caller.commands[0]!, id: "another", location: program("other", "", 8).location };
  for (const commands of [[extra, ...caller.commands], [...caller.commands, extra]]) {
    assert.ok(db.submit("", { update: [{ ...caller, commands }] }).success);
    const named = db.bind("", [])({ selection: { target: "program", id: "caller" } },
      () => ({ success: true, value: 1, warnings: ["use", "another"].map((id) => ({
        ...warning, segments: ["commands", id, "definition", "name"],
      })) }));
    const use = named.warnings!.find((w) => w.path === "$.commands.use.definition.name");
    assert.ok(use);
    assert.deepEqual(use.sources, result.warnings![0].sources);
    assert.equal(use.value, "inner");
    assert.equal(named.warnings!.find((w) => w.segments[1] === "another")?.sources[1]?.line, 8);
  }
});

test.each([
  { name: "kept", props: {}, runs: 2 },
  { name: "dropped", props: { capacity: 0 }, runs: 4 },
])("a changed warning invalidates a reader even when the authored event stays equal, answers $name", ({ props, runs }): void => {
  const db: IDatabase = createDatabase(props);
  let calls: number = 0;
  let reads: number = 0;
  const inspect: ReturnType<typeof db.register<string, string[], "range", "content">> =
    db.register<string, string[], "range", "content">({
      keying: "content", name: "inspect",
      execute(ctx, key) {
        ++calls;
        const reason: string = ctx.member("program", key.input)!.field("name")!.value!;
        return { success: true, value: ["start"], warnings: [{
          kind: "range", severity: "warning", domain: "compiler", producer: "inspect",
          path: "", sources: [], segments: ["name"], iterations: [], value: null,
          expected: "An unambiguous label", reason, fix: "Rename the program.",
        }] };
      },
    });
  const parent: typeof inspect = db.register<string, string[], "range", "content">({
    keying: "content", name: "events",
    execute(ctx, key) {
      ++reads;
      return inspect(ctx, key);
    },
  });
  for (const reason of ["Too short", "Too general"]) {
    assert.ok(db.submit("", [program("p", reason)]).success);
    for (let i: number = 0; i < 2; ++i) {
      const result: ReturnType<IBinding> = db.bind("", [])({ selection: { target: "program", id: "p" } },
        (ctx) => parent(ctx, { type: "content", input: "p" }));
      assert.deepEqual(result.value, ["start"]);
      assert.equal(result.warnings![0].reason, reason);
    }
  }
  assert.equal(calls, runs);
  assert.equal(reads, runs);
});

test.each([
  { name: "reused", props: {}, expected: 1 },
  { name: "computed anew", props: { capacity: 0 }, expected: 3 },
])("$name warnings and causes follow the active call, reference and iteration", ({ props, expected }): void => {
  const db: IDatabase = createDatabase(props);
  const warn: IAutoMovieCompilerRegistry.IRelative<"range"> = {
    kind: "range", severity: "warning", domain: "compiler", producer: "toy",
    path: "", sources: [], segments: ["outputs", 10], iterations: [], value: 10,
    expected: "A selected output", reason: "Output omitted", fix: "Select the output.",
  };
  let runs: number = 0;
  const call: ReturnType<typeof db.register<string, string[], "range", "content">> =
    db.register<string, string[], "range", "content">({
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
    const result: ReturnType<IBinding> = db.bind("", [])({
      selection: { target: "program", id: "outer" }, segments: ["a/b"], iterations: [line],
    }, (ctx) => call(ctx, { type: "content", input: "" }));
    assert.deepEqual(result.value, ["event", "event"]);
    const first: IAutoMovieCompilerFinding = result.warnings![0];
    assert.equal(first.path, '$["a/b"].outputs[2]');
    const nested: IAutoMovieCompilerFinding = first.causes![0];
    assert.deepEqual(nested.iterations, [line, 4]);
    assert.deepEqual(nested.sources.map((source) => source.line), [1, 2, 3, line]);
    assert.equal(result.warnings!.length, 2);
  }
  assert.equal(runs, expected);
});
