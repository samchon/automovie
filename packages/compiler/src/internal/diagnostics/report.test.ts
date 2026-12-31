import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerRegistry,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "../records/IBinding";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";
import { play } from "../test/play";
import { sequence } from "../test/sequence";
import { shot } from "../test/shot";

/** A line of the file that a test speaks of. */
const at = (line: number): IAutoMovieCompilerLocation => ({ file: "film.ts", line, column: 1 });

test("report the current authored field for a shared relative finding", (): void => {
  const db: IDatabase = createDatabase();
  let calls: number = 0;
  const refusal: ReturnType<typeof db.register<string, never, "range">> =
    db.register<string, never, "range">({
      name: "constraint",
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
    db.submit("", [sequence("same", name)]);
    const result: ReturnType<IBinding> = db.bind("", [])({ selection: { target: "sequence", id: "same" } },
      (ctx) => refusal(ctx, { input: "short" }));
    assert.ok(!result.success);
    assert.equal(result.errors[0].value, name);
  }
  assert.equal(calls, 1);
});

test("an explicit reference to a nested declaration includes the target owner chain", (): void => {
  const db: IDatabase = createDatabase();
  const library: IAutoMovieSequence = {
    ...sequence("library", "library", at(4)), entries: [play("definition", shot("inner", "inner", at(6)), at(5))],
  };
  const caller: IAutoMovieSequence = { ...sequence("caller", null, at(1)), entries: [play("use", {
    type: "reference", target: "shot", id: "inner", location: at(3),
    scope: [{ type: "sequence", id: "library" }, { type: "play", id: "definition" }],
  }, at(2))] };
  assert.ok(db.submit("", [caller, library]).success);
  const warning: IAutoMovieCompilerRegistry.IRelative<"range"> = {
    domain: "compiler", producer: "check", severity: "warning", kind: "range", path: "",
    sources: [], iterations: [], segments: ["entries", 0, "shot", "name"], value: null,
    expected: "A longer name", reason: "Name too short", fix: "Lengthen the name.",
  };
  const result: ReturnType<IBinding> = db.bind("", [])({ selection: { target: "sequence", id: "caller" } },
    () => ({ success: true, value: 1, warnings: [warning] }));
  assert.deepEqual(result.warnings![0].sources.map((location) => location.line), [1, 2, 3, 4, 5, 6]);
  assert.equal(result.warnings![0].value, "inner");
  const occurrence = db.bind("", [])({
    selection: { target: "sequence", id: "caller" },
    sourcePath: ["entries", "use", "shot"],
    segments: ["show", "take/2"],
    iterations: [1],
  }, () => ({ success: true, value: 1, warnings: [{ ...warning, segments: ["name"] }] }));
  assert.deepEqual(occurrence.warnings, [{
    ...result.warnings![0], path: '$.show["take/2"].name', segments: ["show", "take/2", "name"], iterations: [1],
  }]);
  const hopped = db.bind("", [])({ selection: { target: "sequence", id: "caller" } },
    () => ({ success: true, value: 1, warnings: [{
      ...warning, segments: ["name"],
      via: [{ segments: ["show", "take/2"], sourcePath: ["entries", "use", "shot"], iteration: 1 }],
    }] }));
  assert.deepEqual(hopped, occurrence);
  const extra = { ...caller.entries[0]!, id: "another", location: at(8) };
  for (const entries of [[extra, ...caller.entries], [...caller.entries, extra]]) {
    assert.ok(db.submit("", { update: [{ ...caller, entries }] }).success);
    const named = db.bind("", [])({ selection: { target: "sequence", id: "caller" } },
      () => ({ success: true, value: 1, warnings: ["use", "another"].map((id) => ({
        ...warning, segments: ["entries", id, "shot", "name"],
      })) }));
    const use = named.warnings!.find((w) => w.path === "$.entries.use.shot.name");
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
  const inspect: ReturnType<typeof db.register<string, string[], "range">> =
    db.register<string, string[], "range">({
      name: "inspect",
      execute(ctx, key) {
        ++calls;
        const reason: string = ctx.member("sequence", key.input)!.field("name")!.value!;
        return { success: true, value: ["start"], warnings: [{
          kind: "range", severity: "warning", domain: "compiler", producer: "inspect",
          path: "", sources: [], segments: ["name"], iterations: [], value: null,
          expected: "An unambiguous label", reason, fix: "Rename the sequence.",
        }] };
      },
    });
  const parent: typeof inspect = db.register<string, string[], "range">({
    name: "events",
    execute(ctx, key) {
      ++reads;
      return inspect(ctx, key);
    },
  });
  for (const reason of ["Too short", "Too general"]) {
    assert.ok(db.submit("", [sequence("p", reason)]).success);
    for (let i: number = 0; i < 2; ++i) {
      const result: ReturnType<IBinding> = db.bind("", [])({ selection: { target: "sequence", id: "p" } },
        (ctx) => parent(ctx, { input: "p" }));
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
  const call: ReturnType<typeof db.register<string, string[], "range">> =
    db.register<string, string[], "range">({
      name: "toy",
      execute() {
        ++runs;
        return { success: true, value: ["event", "event"], warnings: [warn, {
          ...warn, segments: ["outputs", 2], causes: [{
            ...warn, via: [{ segments: ["entries", 0, "shot"], iteration: 4 }],
          }],
        }] };
      },
    });
  const outer: IAutoMovieSequence = { ...sequence("outer", null, at(1)), entries: [play("through", {
    type: "reference", target: "shot", id: "target", location: at(3),
  }, at(2))] };
  for (const line of [5, 8, 9]) {
    db.submit("", [outer, shot("target", "same", at(line))]);
    const result: ReturnType<IBinding> = db.bind("", [])({
      selection: { target: "sequence", id: "outer" }, segments: ["a/b"], iterations: [line],
    }, (ctx) => call(ctx, { input: "" }));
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
