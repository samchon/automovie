import type { IAutoMovieCompilerMotion, IAutoMovieCompilerSelection } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCompilerStorage } from "../../session";
import { createDatabase, type IBinding, type IDatabase } from "../database";
import { finding } from "../diagnostics";
import { program } from "../test/program";
import { query } from "../test/query";
import { archive } from "./archive";

const target: IAutoMovieCompilerSelection<"performance"> = { target: "performance", id: "a" };
const identity: IAutoMovieCompilerStorage.IIdentity = {
  compilerDigest: "sdk", productionDigest: "production", runtime: "node", platform: "win32", architecture: "x64",
};

test("adopt verified data in a fresh session, rebuild corrupt or mismatched bytes", async (): Promise<void> => {
  const files: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  let calls: number = 0;
  const storage: IAutoMovieCompilerStorage = {
    async read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null> { return files.get(address) ?? null; },
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      assert.equal(request.expected, files.get(request.address)?.generation ?? null);
      files.set(request.address, { bytes: request.bytes, size: request.bytes.length, generation: String(calls) });
      return true;
    },
  };
  async function use(compilerDigest: string): Promise<string> {
    function bundle(): IAutoMovieCompilerStorage.IIdentity { return { ...identity, compilerDigest }; }
    const db: IDatabase = createDatabase({ identity: bundle });
    db.submit("", [program("a", "left")]);
    const operation: ReturnType<typeof query<unknown[]>> = query(db, "projection", (ctx, id) => {
      ++calls;
      return [new Float64Array([-0, NaN]), ctx.member("program", id)?.field("name")?.value];
    });
    const warning: IAutoMovieCompilerMotion.IFinding = {
      ...finding("range", ["name"], [program("a").location], "left", "A short label", "Too long", "Trim the label."),
      severity: "warning",
    };
    const result: Awaited<ReturnType<typeof archive>> = await archive(db, "", bundle, target, storage, () => ({
      ...db.bind("", [])({}, (ctx) => ({ success: true, value: operation(ctx, "a") })),
      warnings: [warning],
    }));
    assert.ok(result.success);
    assert.deepEqual(result.warnings, [warning]);
    const read: ReturnType<IBinding> = db.bind("", [])({}, (ctx) => ({ success: true, value: operation(ctx, "a") }));
    assert.deepEqual(read.value, [new Float64Array([-0, NaN]), "left"]);
    if (result.value.type === "restored") {
      db.submit("", [program("a", "left", 8)]);
      const moved: ReturnType<IBinding> = db.bind("", [])({}, (ctx) => ({ success: true, value: operation(ctx, "a") }));
      assert.deepEqual(moved.value, read.value);
      assert.equal(calls, 1);
      db.submit("", [program("a", "right", 9)]);
      const changed: ReturnType<IBinding> = db.bind("", [])({}, (ctx) => ({ success: true, value: operation(ctx, "a") }));
      assert.deepEqual(changed.value, [new Float64Array([-0, NaN]), "right"]);
    }
    return result.value.type;
  }
  assert.equal(await use("one"), "rebuilt");
  assert.equal(await use("one"), "restored");
  assert.equal(calls, 2);
  files.values().next().value!.bytes[0] ^= 1;
  assert.equal(await use("one"), "rebuilt");
  assert.equal(await use("two"), "rebuilt");
  assert.equal(calls, 4);
});

test("keep native located errors and warnings without publishing a partial product", async (): Promise<void> => {
  const db: IDatabase = createDatabase({ identity: () => identity });
  const error: IAutoMovieCompilerMotion.IFinding = {
    domain: "physical-simulation", severity: "error", kind: "body", value: "prop",
    path: "$.simulations[2]", sources: [program("a").location], segments: ["simulations", 2],
    iterations: [3], expected: "A bound body", reason: "Missing body", fix: "Bind a body.",
  };
  const warning: IAutoMovieCompilerMotion.IFinding = { ...error, severity: "warning", kind: "budget" };
  const result: Awaited<ReturnType<typeof archive>> = await archive(db, "", () => identity, target, {
    async read(): Promise<null> { return null; },
    async store(): Promise<boolean> { return assert.fail("published a partial result"); },
  }, () => ({ success: false, value: [1], errors: [error], warnings: [warning] }));
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.deepEqual(result.errors, [error]);
  assert.deepEqual(result.warnings, [warning]);
});

test("reject stale, closed, conflicting and failed asynchronous publication", async (): Promise<void> => {
  for (const condition of ["edit", "close", "swap", "conflict", "io"]) {
    let current: IAutoMovieCompilerStorage.IIdentity = identity;
    const db: IDatabase = createDatabase({ identity: () => current });
    const operation: ReturnType<typeof query<number>> = query(db, "test", () => 42);
    const result: Awaited<ReturnType<typeof archive>> = await archive(db, "", () => current, target, {
      async read(): Promise<null> { return null; },
      async store(): Promise<boolean> {
        if (condition === "edit") db.submit("", [program("new")]);
        if (condition === "close") db.close();
        if (condition === "swap") current = { ...identity, compilerDigest: "other" };
        if (condition === "io") throw new Error("disk full");
        return condition !== "conflict";
      },
    }, () => db.bind("", [])({}, (ctx) => ({ success: true, value: operation(ctx, "a") })));
    assert.ok(!result.success);
    assert.equal(result.errors[0].kind, condition === "io" ? "storage" : "stale");
  }
});

test("restore archived queries across unrelated declaration edits and rebuild when a read input changes", async (): Promise<void> => {
  const files: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  let calls: number = 0;
  const storage: IAutoMovieCompilerStorage = {
    async read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null> { return files.get(address) ?? null; },
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      assert.equal(request.expected, files.get(request.address)?.generation ?? null);
      files.set(request.address, { bytes: request.bytes, size: request.bytes.length, generation: String(calls) });
      return true;
    },
  };
  async function run(nameA: string, nameB: string): Promise<string> {
    const db: IDatabase = createDatabase({ identity: () => identity });
    try {
      db.submit("", [program("a", nameA), program("unrelated", nameB)]);
      const leaf: ReturnType<typeof query<string | undefined>> = query(db, "leaf", (ctx, id) => {
        ++calls;
        return ctx.member("program", id)?.field("name")?.value;
      });
      const outer: ReturnType<typeof query<string>> = query(db, "outer", (ctx, id) =>
        `val:${leaf(ctx, id) ?? ""}`);
      const result = await archive(db, "", () => identity, target, storage, () =>
        db.bind("", [])({}, (ctx) => ({ success: true, value: outer(ctx, "a") })));
      assert.ok(result.success);
      const value = db.bind("", [])({}, (ctx) => ({ success: true, value: outer(ctx, "a") }));
      assert.equal(value.value, `val:${nameA}`);
      return result.value.type;
    } finally {
      db.close();
    }
  }
  assert.equal(await run("left", "v1"), "rebuilt");
  assert.equal(calls, 1);
  // Editing an unrelated declaration in the same entry must not miss the archive.
  assert.equal(await run("left", "v2"), "restored");
  assert.equal(calls, 1);
  // Editing the observed input triggers a verified rebuild.
  assert.equal(await run("right", "v2"), "rebuilt");
  assert.equal(calls, 2);
});

test("restored archive memos verify per-memo input edges incrementally across post-restore edits", async (): Promise<void> => {
  const files: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  let callsA: number = 0;
  let callsB: number = 0;
  const storage: IAutoMovieCompilerStorage = {
    async read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null> { return files.get(address) ?? null; },
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      files.set(request.address, { bytes: request.bytes, size: request.bytes.length, generation: String(files.size + 1) });
      return true;
    },
  };
  // Build archive in session 1 covering two independent queries leafA and leafB.
  const first: IDatabase = createDatabase({ identity: () => identity });
  try {
    first.submit("", [program("a", "alpha"), program("b", "beta")]);
    const leafA = query(first, "leafA", (ctx, id) => { ++callsA; return ctx.member("program", id)?.field("name")?.value ?? ""; });
    const leafB = query(first, "leafB", (ctx, id) => { ++callsB; return ctx.member("program", id)?.field("name")?.value ?? ""; });
    const res = await archive(first, "", () => identity, target, storage, () =>
      first.bind("", [])({}, (ctx) => ({ success: true, value: `${leafA(ctx, "a")}:${leafB(ctx, "b")}` })));
    assert.ok(res.success && res.value.type === "rebuilt");
    assert.deepEqual({ callsA, callsB }, { callsA: 1, callsB: 1 });
  } finally {
    first.close();
  }
  // Restore in session 2, then edit ONLY program("b"): leafA must verify incrementally with 0 re-executions!
  const second: IDatabase = createDatabase({ identity: () => identity });
  try {
    second.submit("", [program("a", "alpha"), program("b", "beta")]);
    const leafA = query(second, "leafA", (ctx, id) => { ++callsA; return ctx.member("program", id)?.field("name")?.value ?? ""; });
    const leafB = query(second, "leafB", (ctx, id) => { ++callsB; return ctx.member("program", id)?.field("name")?.value ?? ""; });
    const res = await archive(second, "", () => identity, target, storage, () =>
      second.bind("", [])({}, (ctx) => ({ success: true, value: `${leafA(ctx, "a")}:${leafB(ctx, "b")}` })));
    assert.ok(res.success && res.value.type === "restored");
    assert.deepEqual({ callsA, callsB }, { callsA: 1, callsB: 1 });

    second.submit("", { update: [program("b", "gamma")] });
    const after = second.bind("", [])({}, (ctx) => ({ success: true, value: `${leafA(ctx, "a")}:${leafB(ctx, "b")}` }));
    assert.equal(after.value, "alpha:gamma");
    assert.deepEqual({ callsA, callsB }, { callsA: 1, callsB: 2 });
  } finally {
    second.close();
  }
});

test("composite query keys with interned or specified values restore on the first reload", async (): Promise<void> => {
  const files: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  let buildCalls: number = 0;
  let directCalls: number = 0;
  let compositeCalls: number = 0;
  const storage: IAutoMovieCompilerStorage = {
    async read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null> { return files.get(address) ?? null; },
    async store(request: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      files.set(request.address, { bytes: request.bytes, size: request.bytes.length, generation: String(files.size + 1) });
      return true;
    },
  };
  async function run(): Promise<string> {
    const db: IDatabase = createDatabase({ identity: () => identity });
    try {
      db.submit("", [program("a", "alpha")]);
      db.register<string, { readonly name: string }, string, "content">({
        name: "test.baseSlice", keying: "content",
        execute: (_ctx, key) => ({ success: true, value: { name: key.input } }),
      });
      const base = db.register<string, { readonly slice: { readonly name: string } }, string, "content">({
        name: "test.base", keying: "content",
        execute: (ctx, key) => {
          ++buildCalls;
          const slice = { name: String(ctx.member("program", key.input)?.field("name")?.value ?? "") };
          ctx.specify?.("test.baseSlice", key.input, { success: true, value: slice });
          return { success: true, value: { slice } };
        },
      });
      const direct = db.register<{ readonly name: string }, string, string, "content">({
        name: "test.direct", keying: "content",
        execute: (_ctx, key) => {
          ++directCalls;
          return { success: true, value: `direct:${key.input.name}` };
        },
      });
      const composite = db.register<{ readonly slice: { readonly name: string }; readonly tag: string }, string, string, "content">({
        name: "test.composite", keying: "content",
        execute: (_ctx, key) => {
          ++compositeCalls;
          return { success: true, value: `composite:${key.input.slice.name}:${key.input.tag}` };
        },
      });
      const outer = db.register<string, string, string, "content">({
        name: "test.outer", keying: "content", opaque: true,
        execute: (ctx, key) => {
          const b = base(ctx, { type: "content", input: key.input });
          if (!b.success) return b;
          const d = direct(ctx, { type: "content", input: b.value.slice });
          if (!d.success) return d;
          const c = composite(ctx, { type: "content", input: { slice: b.value.slice, tag: "v1" } });
          if (!c.success) return c;
          return { success: true, value: `${d.value}|${c.value}` };
        },
      });
      const adopted = await archive(db, "", () => identity, target, storage, () =>
        db.bind("", [])({}, (ctx) => outer(ctx, { type: "content", input: "a" })));
      if (!adopted.success) assert.fail(JSON.stringify(adopted.errors));
      return adopted.value.type;
    } finally {
      db.close();
    }
  }
  assert.equal(await run(), "rebuilt");
  assert.deepEqual({ buildCalls, directCalls, compositeCalls }, { buildCalls: 1, directCalls: 1, compositeCalls: 1 });
  assert.equal(await run(), "restored");
  assert.deepEqual({ buildCalls, directCalls, compositeCalls }, { buildCalls: 1, directCalls: 1, compositeCalls: 1 });
});
