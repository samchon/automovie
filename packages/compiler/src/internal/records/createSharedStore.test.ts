import type { IAutoMovieCompilerSharedStore } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { box } from "../test/box";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { SHARED_STORE } from "./SHARED_STORE";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";

describe("Caller-owned bounded shared invariant store", (): void => {
  test("shares pure invariant answers across sessions and invalidates on exact input or code version changes", (): void => {
    const shared: IAutoMovieCompilerSharedStore = AutoMovieCompiler.createSharedStore({
      version: "v1",
      capacity: 1024 * 1024,
    });
    try {
      const runs: string[] = [];
      const takeRuns = (): string[] => runs.splice(0);
      const openSession = (compilerDigest: string) => {
        const db = createDatabase({
          shared,
          identity: () => ({
            productionDigest: "p",
            compilerDigest,
            runtime: "node",
            platform: "any",
            architecture: "any",
          }),
        });
        const pure = db.register<number, { readonly sign: number; readonly doubled: number }, never>({
          name: "shared.pure",
          execute(_context, { input }) {
            runs.push(`${compilerDigest}:${Object.is(input, -0) ? "-0" : input}`);
            return {
              success: true,
              value: { sign: Object.is(input, -0) ? -1 : 1, doubled: input * 2 },
            };
          },
        });
        const impure = db.register<string, string, never>({
          name: "shared.impure",
          execute(context, { input }) {
            runs.push(`impure:${compilerDigest}:${input}`);
            return {
              success: true,
              value: context.member("sequence", input)?.field("name")?.value ?? "",
            };
          },
        });
        return { db, pure, impure };
      };

      const first = openSession("digest-a");
      const second = openSession("digest-a");
      const otherCode = openSession("digest-b");
      try {
        assert.ok(first.db.submit("", [sequence("s", "alpha")]).success);
        assert.ok(second.db.submit("", [sequence("s", "beta")]).success);

        // Cold computation populates shared store; second session hits without executing.
        const a0 = read(first.db, (context) => first.pure(context, { input: 0 }));
        const b0 = read(second.db, (context) => second.pure(context, { input: 0 }));
        assert.ok(a0.success && b0.success);
        assert.deepEqual(b0.value, a0.value);
        assert.deepEqual(takeRuns(), ["digest-a:0"]);

        // Exact comparison distinguishes -0 from +0, and changing input back hits original.
        const neg0 = read(second.db, (context) => second.pure(context, { input: -0 }));
        assert.ok(neg0.success);
        assert.equal(neg0.value.sign, -1);
        assert.deepEqual(takeRuns(), ["digest-a:-0"]);

        const one = read(second.db, (context) => second.pure(context, { input: 1 }));
        assert.ok(one.success);
        assert.deepEqual(one.value, { sign: 1, doubled: 2 });
        assert.deepEqual(takeRuns(), ["digest-a:1"]);

        const backTo0 = read(second.db, (context) => second.pure(context, { input: 0 }));
        assert.ok(backTo0.success);
        assert.deepEqual(backTo0.value, a0.value);
        assert.deepEqual(takeRuns(), []);

        // Changing code version (compilerDigest) misses and stores under its own partition.
        const c0 = read(otherCode.db, (context) => otherCode.pure(context, { input: 0 }));
        assert.ok(c0.success);
        assert.deepEqual(takeRuns(), ["digest-b:0"]);
        // Original version still hits.
        assert.ok(read(second.db, (context) => second.pure(context, { input: 0 })).success);
        assert.deepEqual(takeRuns(), []);

        // Unrelated declaration edit in second session still hits the shared store.
        assert.ok(second.db.submit("", { add: [sequence("unrelated", "x")] }).success);
        assert.ok(read(second.db, (context) => second.pure(context, { input: -0 })).success);
        assert.deepEqual(takeRuns(), []);

        // Non-invariant queries (reading declarations) never share across sessions.
        const impA = read(first.db, (context) => first.impure(context, { input: "s" }));
        const impB = read(second.db, (context) => second.impure(context, { input: "s" }));
        assert.ok(impA.success && impB.success);
        assert.deepEqual([impA.value, impB.value], ["alpha", "beta"]);
        assert.deepEqual(takeRuns(), ["impure:digest-a:s", "impure:digest-a:s"]);

        // Different store version never shares with v1.
        const otherStore = createSharedStore({ version: "v2" });
        const dbV2 = createDatabase({ shared: otherStore });
        const pureV2 = dbV2.register<number, number, never>({
          name: "shared.pure",
          execute: (_context, { input }) => {
            runs.push(`v2:${input}`);
            return { success: true, value: input * 2 };
          },
        });
        assert.equal(read(dbV2, (context) => pureV2(context, { input: 0 })).value, 0);
        assert.deepEqual(takeRuns(), ["v2:0"]);
        dbV2.close();
        otherStore.close();
      } finally {
        first.db.close();
        second.db.close();
        otherCode.db.close();
      }
    } finally {
      shared.close();
    }
  });

  test("stores no more than its capacity and releases all entries on close", (): void => {
    const chunk: number = 4096;
    const shared = createSharedStore({ capacity: chunk * 3 });
    const db = createDatabase({ capacity: 0, shared });
    let calls: number = 0;
    const make = db.register<number, Uint8Array, never>({
      name: "shared.chunk",
      execute: (_context, { input }) => {
        ++calls;
        return { success: true, value: new Uint8Array(chunk).fill(input) };
      },
    });
    try {
      for (const id of [1, 2, 1, 3, 4, 5]) {
        const res = read(db, (context) => make(context, { input: id }));
        assert.ok(res.success && res.value[0] === id);
        assert.ok(shared.bytes <= shared.capacity);
      }
      assert.ok(shared.size > 0 && shared.size <= 3);
      const beforeClose: number = calls;
      shared.close();
      assert.equal(shared.size, 0);
      assert.equal(shared.bytes, 0);
      // After close, queries recompute and nothing is written back.
      assert.ok(read(db, (context) => make(context, { input: 1 })).success);
      assert.equal(calls, beforeClose + 1);
      assert.equal(shared.size, 0);
    } finally {
      db.close();
      shared.close();
    }
  });

  test("an array that several answers hold counts once, and until the last of them is gone", (): void => {
    const chunk: number = 4096;
    const shared = createSharedStore();
    const db = createDatabase({ shared });
    const ran: string[] = [];
    const part = db.register<string, Uint8Array, never>({
      name: "shared.part",
      execute: (_context, { input }) => {
        ran.push(input);
        return { success: true, value: new Uint8Array(chunk) };
      },
    });
    const whole = db.register<string, { readonly id: string; readonly part: Uint8Array }, never>({
      name: "shared.whole",
      execute: (context, { input }) => {
        ran.push(input);
        return { success: true, value: { id: input, part: part(context, { input: input[0]! }).value! } };
      },
    });
    const ask = (id: string): readonly string[] => {
      const { value } = read(db, (context) => whole(context, { input: id }));
      assert.deepEqual([value?.id, value?.part.length], [id, chunk]);
      return ran.splice(0);
    };
    try {
      assert.deepEqual([ask("a1"), ask("a2"), ask("a3")], [["a1", "a"], ["a2"], ["a3"]]);
      // Four answers hold the one array. What each has alone is far below another one.
      assert.equal(shared.size, 4);
      assert.ok(shared.bytes >= chunk && shared.bytes < chunk + chunk / 4, `${shared.bytes} bytes`);
    } finally {
      db.close();
      shared.close();
    }
    const bounded = createSharedStore({ capacity: 100 });
    const array: object = {};
    const steps: readonly (readonly [size: number, alone: number, owner: object])[] = [
      [1, 8, array], [2, 8, array], [3, 4, {}], [3, 2, {}], [4, 0, array],
    ];
    // Bytes behind each write. The fourth does not fit any more. The fifth brings nothing but the array, which is there.
    const bytes: readonly number[] = steps.map(([size, alone, owner], index) => {
      bounded[SHARED_STORE].write("held", "", `${index}`, { success: true, value: null }, new Map([[owner, 40], [{}, alone]]));
      assert.equal(bounded.size, size, `after write ${index}`);
      return bounded.bytes;
    });
    assert.deepEqual(bytes, [48, 56, 100, 100, 100]);
    // What is stored stays, whatever comes behind it.
    assert.deepEqual(steps.map((_, index) => bounded[SHARED_STORE].read("held", "", `${index}`) !== undefined), [true, true, true, false, true]);
    bounded.close();
    assert.equal(bounded.bytes, 0);
  });

  test("Salsa durability tiers validate untouched asset subgraphs in O(1) and invalidate on asset root reordering", (): void => {
    const verified: string[] = [];
    const executed: string[] = [];
    const db = createDatabase({
      observe(event) {
        if (event.type === "verify") verified.push(event.name);
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const asset = query(db, "asset", (context) =>
        context.member("model", "box")?.child("parts")?.child(0)?.child("shape")?.value,
      );
      const modelOrder = query(db, "modelOrder", (context) =>
        context.index("model").map((member) => member.id),
      );
      const volatile = query(db, "volatile", (context) => {
        const shape = asset(context, "");
        const seq = context.member("sequence", "play")?.field("name")?.value ?? "";
        return `${shape?.type ?? "none"}:${seq}`;
      });
      const boxA = { ...box(1), id: "box" };
      const boxB = { ...box(2), id: "boxB" };
      assert.ok(db.submit("", [boxA, boxB, sequence("play", "one")]).success);
      assert.equal(read(db, (context) => volatile(context, "")), "box:one");
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), ["box", "boxB"]);
      verified.length = 0;
      executed.length = 0;

      // Editing a low-durability sequence skips verifying high-durability asset queries.
      assert.ok(db.submit("", { update: [sequence("play", "two")] }).success);
      assert.equal(read(db, (context) => volatile(context, "")), "box:two");
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), ["box", "boxB"]);
      assert.ok(!verified.includes("asset"));
      assert.ok(!verified.includes("modelOrder"));
      assert.deepEqual(executed, ["volatile"]);

      // Reordering high-durability roots invalidates high-durability index queries.
      verified.length = 0;
      executed.length = 0;
      assert.ok(db.submit("", [boxB, boxA, sequence("play", "two")]).success);
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), ["boxB", "box"]);
      assert.ok(executed.includes("modelOrder"));

      // Editing a high-durability model invalidates and recomputes asset.
      verified.length = 0;
      executed.length = 0;
      assert.ok(db.submit("", { update: [{ ...box(3), id: "box" }] }).success);
      assert.equal(read(db, (context) => volatile(context, "")), "box:two");
      assert.ok(executed.includes("asset"));

      // Companion Item 13: mixed rejected replace retains prior valid root while valid sibling updates and omitted roots vanish.
      const badBox = { ...box(4), id: "box", illegal: (): void => {} } as unknown as ReturnType<typeof box>;
      const seqNext = sequence("play", "three");
      const mixed = db.submit("", [badBox, seqNext]);
      assert.ok(!mixed.success);
      assert.equal(mixed.errors[0]?.kind, "function");
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), ["box"]);
      assert.equal(read(db, (context) => volatile(context, "")), "box:three");
    } finally {
      db.close();
    }
  });

  test("rejects transitive handles in opaque/shareable values and diagnostics, isolates shared outer copies, and keeps what it has stored when it is full (Item 10)", (): void => {
    const shared = createSharedStore({ capacity: 1024 * 1024 });
    const dbA = createDatabase({ shared });
    const dbB = createDatabase({ shared });
    try {
      // Transitive handle inside nested opaque object or diagnostic value must be rejected before local/shared admission.
      const leakNested = dbA.register<number, { readonly nested: readonly unknown[] }, never>({
        name: "opaque.leakNested",
        opaque: true,
        shareable: true,
        execute: (context) => ({ success: true, value: { nested: [context] } }),
      });
      const leakDiag = dbA.register<
        number,
        { readonly ok: boolean },
        "leak",
        { readonly ok: boolean }
      >({
        name: "opaque.leakDiag",
        opaque: true,
        shareable: true,
        execute: (context) => ({
          success: false,
          value: { ok: false },
          errors: [{
            domain: "compiler",
            severity: "error",
            producer: "opaque.leakDiag",
            kind: "leak",
            path: "",
            segments: [],
            sources: [],
            iterations: [],
            value: { handle: context } as unknown as null,
            expected: "",
            reason: "",
            fix: "",
          }],
        }),
      });
      assert.throws(() => read(dbA, (context) => leakNested(context, { input: 1 })), /escaped/);
      assert.throws(() => read(dbA, (context) => leakDiag(context, { input: 1 })), /escaped/);
      assert.equal(shared.size, 0);

      // Shared plain hit returns isolated outer Map/Uint8Array copies across sessions.
      const makeMutable = (target: typeof dbA) =>
        target.register<number, { readonly m: Map<string, number>; readonly b: Uint8Array }, never>({
          name: "shared.mutableOut",
          execute: (_context, { input }) => ({
            success: true,
            value: { m: new Map([["v", input]]), b: new Uint8Array([input]) },
          }),
        });
      const mA = makeMutable(dbA);
      const mB = makeMutable(dbB);
      const outA = read(dbA, (context) => mA(context, { input: 5 }));
      assert.ok(outA.success);
      outA.value.m.set("v", 99);
      outA.value.b[0] = 99;
      const outB = read(dbB, (context) => mB(context, { input: 5 }));
      assert.ok(outB.success);
      assert.equal(outB.value.m.get("v"), 5);
      assert.equal(outB.value.b[0], 5);

      // Two entries of `N + 40` bytes fit, so the third answer is made each time that it is asked for.
      const N: number = 1024;
      const bounded = createSharedStore({ capacity: 2 * (N + 40) });
      const localZero = createDatabase({ capacity: 0, shared: bounded });
      const ran: number[] = [];
      const bufQ = localZero.register<number, ArrayBuffer, never>({
        name: "shared.full",
        execute: (_context, { input }) => {
          ran.push(input);
          const buf = new ArrayBuffer(N);
          new Uint8Array(buf)[0] = input;
          return { success: true, value: buf };
        },
      });
      try {
        for (const id of [1, 2, 1, 3, 1, 2, 3]) {
          const got = read(localZero, (context) => bufQ(context, { input: id }));
          assert.ok(got.success && new Uint8Array(got.value)[0] === id);
        }
        assert.deepEqual(ran, [1, 2, 3, 3]);
        assert.equal(bounded.bytes, 2 * (N + 40));
        // Closing shared twice is idempotent and prevents repopulation.
        bounded.close();
        bounded.close();
        assert.equal(bounded.size, 0);
        assert.equal(bounded.bytes, 0);
      } finally {
        localZero.close();
        bounded.close();
      }
    } finally {
      dbA.close();
      dbB.close();
      shared.close();
    }
  });
});
