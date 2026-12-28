import type {
  IAutoMovieCompilerSharedStore,
  IAutoMovieCompilerStorage,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerGenerator } from "../../session";
import { box } from "../test/box";
import { query } from "../test/query";
import { read } from "../test/read";
import { cubeModel } from "../test/saloonRooms";
import { sequence } from "../test/sequence";
import { SHARED_STORE } from "./SHARED_STORE";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { keepResult } from "./keepResult";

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

  test("partitions shared answers by installed generators and model factories while reusing equivalent contracts", (): void => {
    const shared = createSharedStore({
      version: "v1",
      capacity: 1024 * 1024,
    });
    const runs: string[] = [];
    const takeRuns = (): string[] => runs.splice(0);
    const prepareA = (): never => assert.fail("unused");
    const prepareB = (): never => assert.fail("unused");
    const makeFactory = (
      revision: string,
      prepare: () => never,
    ): NonNullable<AutoMovieCompiler.IProps["modelFactories"]>["human"] => ({
      ears: { studio: { revision, outline: false, prepare } },
    });
    const makeGenerator = (
      label: string,
      version?: string,
    ): IAutoMovieCompilerGenerator => ({
      ...(version !== undefined && { version }),
      products: {},
      install: () => () => ({
        product: () => ({ success: false, value: null, errors: [] }),
      }),
      durability: { [label]: 2 },
    });
    const genA: IAutoMovieCompilerGenerator = makeGenerator("genA");
    const genB: IAutoMovieCompilerGenerator = makeGenerator("genB");
    const verA1: IAutoMovieCompilerGenerator = makeGenerator("verA", "contract-v1");
    const verA2: IAutoMovieCompilerGenerator = makeGenerator("verA", "contract-v1");
    const verB: IAutoMovieCompilerGenerator = makeGenerator("verB", "contract-v2");
    const open = (label: string, props: AutoMovieCompiler.IProps) => {
      const db = createDatabase({ shared, ...props });
      const ask = db.register<string, string, never>({
        name: "shared.installed",
        execute: (_context, { input }) => {
          runs.push(`${label}:${input}`);
          return { success: true, value: `${label}:${input}` };
        },
      });
      return {
        db,
        ask: (input: string): string => {
          const result = read(db, (context) => ask(context, { input }));
          assert.ok(result.success);
          return result.value;
        },
      };
    };
    const default1 = open("default-1", {});
    const default2 = open("default-2", { generators: [], modelFactories: { human: undefined } });
    const default3 = open("default-3", { modelFactories: { human: {} } });
    // Fresh wrapper objects around the same prepare function and revision reuse.
    const facA1 = open("factory-a-1", { modelFactories: { human: makeFactory("one", prepareA) } });
    const facA2 = open("factory-a-2", { modelFactories: { human: makeFactory("one", prepareA) } });
    // Same revision string with a different prepare implementation stays isolated.
    const facAOtherFn = open("factory-a-fnB", { modelFactories: { human: makeFactory("one", prepareB) } });
    // Same prepare function with a different revision stays isolated.
    const facATwo = open("factory-a-two", { modelFactories: { human: makeFactory("two", prepareA) } });
    // Unversioned generators reuse only by object identity and stay isolated across instances.
    const withGenA1 = open("gen-a-1", { generators: [genA] });
    const withGenA2 = open("gen-a-2", { generators: [genA] });
    const withGenB = open("gen-b", { generators: [genB] });
    // Distinct generators declaring the same explicit version share; different versions isolate.
    const withVerA1 = open("ver-a-1", { generators: [verA1] });
    const withVerA2 = open("ver-a-2", { generators: [verA2] });
    const withVerB = open("ver-b", { generators: [verB] });
    try {
      assert.equal(default1.ask("k"), "default-1:k");
      assert.equal(default2.ask("k"), "default-1:k");
      assert.equal(default3.ask("k"), "default-1:k");
      assert.deepEqual(takeRuns(), ["default-1:k"]);

      assert.equal(facA1.ask("k"), "factory-a-1:k");
      assert.equal(facA2.ask("k"), "factory-a-1:k");
      assert.deepEqual(takeRuns(), ["factory-a-1:k"]);

      assert.equal(facAOtherFn.ask("k"), "factory-a-fnB:k");
      assert.equal(facATwo.ask("k"), "factory-a-two:k");
      assert.deepEqual(takeRuns(), ["factory-a-fnB:k", "factory-a-two:k"]);

      assert.equal(withGenA1.ask("k"), "gen-a-1:k");
      assert.equal(withGenA2.ask("k"), "gen-a-1:k");
      assert.deepEqual(takeRuns(), ["gen-a-1:k"]);

      assert.equal(withGenB.ask("k"), "gen-b:k");
      assert.deepEqual(takeRuns(), ["gen-b:k"]);

      assert.equal(withVerA1.ask("k"), "ver-a-1:k");
      assert.equal(withVerA2.ask("k"), "ver-a-1:k");
      assert.deepEqual(takeRuns(), ["ver-a-1:k"]);

      assert.equal(withVerB.ask("k"), "ver-b:k");
      assert.deepEqual(takeRuns(), ["ver-b:k"]);

      // Scoped registries isolate unversioned custom generators, preserve built-in sharing,
      // and prevent parents of private invariant children from poisoning unscoped partitions.
      const db1 = createDatabase({ shared, generators: [genA] });
      const db2 = createDatabase({ shared, generators: [genB] });
      try {
        const builtin1 = db1.scopeRegistry("").register<number, number, never>({
          name: "builtin.pure",
          execute: (_context, { input }) => {
            runs.push(`builtin1:${input}`);
            return { success: true, value: input + 100 };
          },
        });
        const builtin2 = db2.scopeRegistry("").register<number, number, never>({
          name: "builtin.pure",
          execute: (_context, { input }) => {
            runs.push(`builtin2:${input}`);
            return { success: true, value: input + 100 };
          },
        });
        const ext1 = db1.scopeRegistry(shared[SHARED_STORE].identify([genA])).register<number, number, never>({
          name: "ext.scale",
          execute: (_context, { input }) => {
            runs.push(`ext1:${input}`);
            return { success: true, value: input * 2 };
          },
        });
        const ext2 = db2.scopeRegistry(shared[SHARED_STORE].identify([genB])).register<number, number, never>({
          name: "ext.scale",
          execute: (_context, { input }) => {
            runs.push(`ext2:${input}`);
            return { success: true, value: input * 3 };
          },
        });
        const parent1 = db1.scopeRegistry("").register<number, number, never>({
          name: "builtin.wrapsExt",
          execute: (context, { input }) => {
            runs.push(`parent1:${input}`);
            const child = ext1(context, { input });
            return { success: true, value: (child.value ?? 0) + 1 };
          },
        });
        const parent2 = db2.scopeRegistry("").register<number, number, never>({
          name: "builtin.wrapsExt",
          execute: (context, { input }) => {
            runs.push(`parent2:${input}`);
            const child = ext2(context, { input });
            return { success: true, value: (child.value ?? 0) + 1 };
          },
        });

        assert.equal(read(db1, (context) => builtin1(context, { input: 5 })).value, 105);
        assert.equal(read(db2, (context) => builtin2(context, { input: 5 })).value, 105);
        assert.deepEqual(takeRuns(), ["builtin1:5"]);

        // Alternating 8 and 16 calls across both unversioned generators never cross-contaminate.
        for (const n of [8, 16]) {
          for (let i: number = 0; i < n; ++i) {
            assert.equal(read(db1, (context) => ext1(context, { input: 3 })).value, 6);
            assert.equal(read(db2, (context) => ext2(context, { input: 3 })).value, 9);
          }
        }
        assert.deepEqual(takeRuns(), ["ext1:3", "ext2:3"]);

        // Unscoped parent calling a privately scoped invariant child never poisons session 2.
        assert.equal(read(db1, (context) => parent1(context, { input: 3 })).value, 7);
        assert.equal(read(db2, (context) => parent2(context, { input: 3 })).value, 10);
        assert.deepEqual(takeRuns(), ["parent1:3", "parent2:3"]);
      } finally {
        db1.close();
        db2.close();
      }
    } finally {
      for (const session of [
        default1,
        default2,
        default3,
        facA1,
        facA2,
        facAOtherFn,
        facATwo,
        withGenA1,
        withGenA2,
        withGenB,
        withVerA1,
        withVerA2,
        withVerB,
      ])
        session.db.close();
      shared.close();
    }
  });

  test("re-verifies parent over an absent high-durability dependency after add-run-remove so archived reads stay sound", async (): Promise<void> => {
    const objects: Map<string, { readonly generation: string; readonly bytes: Uint8Array; readonly size: number }> = new Map();
    const storage: IAutoMovieCompilerStorage = {
      async read(address) {
        const entry = objects.get(address);
        return entry ? { ...entry, bytes: entry.bytes.slice() } : null;
      },
      async store({ address, expected, bytes }) {
        const current = objects.get(address);
        if ((current?.generation ?? null) !== expected) return false;
        objects.set(address, {
          generation: String(Number(expected ?? "0") + 1),
          bytes: bytes.slice(),
          size: bytes.length,
        });
        return true;
      },
    };
    const identity = () => ({
      productionDigest: "p",
      compilerDigest: "c",
      runtime: "node",
      platform: "any",
      architecture: "any",
    });
    const open = () => {
      const db = createDatabase({ identity });
      const child = db.register<string, boolean, never>({
        name: "aba.child",
        execute: (context, { input }) => ({
          success: true,
          value: context.member("model", input) !== undefined,
        }),
      });
      const parent = db.register<string, string, never>({
        name: "aba.parent",
        execute: (context, { input }) => ({
          success: true,
          value: child(context, { input }).value ? "present" : "absent",
        }),
      });
      return { db, child, parent };
    };

    const s1 = open();
    const s2 = open();
    try {
      assert.equal(read(s1.db, (context) => s1.parent(context, { input: "ghost" })).value, "absent");
      assert.ok(s1.db.submit("", { add: [{ ...box(1), id: "ghost" }] }).success);
      assert.equal(read(s1.db, (context) => s1.child(context, { input: "ghost" })).value, true);
      assert.ok(s1.db.submit("", { remove: [{ type: "model", id: "ghost" }] }).success);

      const saved = await keepResult({
        store: s1.db.store,
        identity,
        entry: "",
        segments: [],
        look: () => s1.db.snapshot("") ?? null,
        request: {
          key: ["aba", "ghost"],
          run: () => s1.db.bind("", [])({}, (context) => s1.parent(context, { input: "ghost" })),
        },
        storage,
      });
      assert.ok(saved.success);
      assert.equal(saved.value.value, "absent");

      // A fresh empty session must restore "absent" from the archive (proving archived reads recorded absence, not child's stale "present" read).
      const restored = await keepResult({
        store: s2.db.store,
        identity,
        entry: "",
        segments: [],
        look: () => s2.db.snapshot("") ?? null,
        request: {
          key: ["aba", "ghost"],
          run: () => s2.db.bind("", [])({}, (context) => s2.parent(context, { input: "ghost" })),
        },
        storage,
      });
      assert.ok(restored.success);
      assert.equal(restored.value.type, "restored");
      assert.equal(restored.value.value, "absent");
    } finally {
      s1.db.close();
      s2.db.close();
    }
  });

  test.each([8, 16])("skips verifying untouched high-durability subgraphs across sibling edits at %i models", (count): void => {
    const verified: string[] = [];
    const executed: string[] = [];
    const db = createDatabase({
      observe(event) {
        if (event.type === "verify") verified.push(event.name);
        if (event.type === "execute") executed.push(event.name);
      },
    });
    try {
      const inner = query(db, "inner", (context, id): number => {
        const shape = context.member("model", id)?.child("parts")?.child(0)?.child("shape")?.value;
        return shape && "width" in shape && typeof shape.width === "number" ? shape.width : -1;
      });
      const outer = query(db, "outer", (context, id) => inner(context, id) * 10);
      const modelOrder = query(db, "modelOrder", (context) =>
        context.index("model").map((member) => member.id),
      );
      const ids: readonly string[] = Array.from({ length: count }, (_, i) => `m-${i}`);
      const part: IAutoMoviePartModel = cubeModel("part-a", 0.2);
      assert.ok(db.submit("", [...ids.map((id, i) => ({ ...box(i + 1), id })), part]).success);

      for (const [i, id] of ids.entries())
        assert.equal(read(db, (context) => outer(context, id)), (i + 1) * 10);
      assert.equal(read(db, (context) => outer(context, "late")), -10);
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), ids);
      assert.equal(executed.length, 2 * (count + 1) + 1);
      verified.length = 0;
      executed.length = 0;

      // Editing one sibling tier-2 model skips verifying every untouched model subgraph and absent lookup.
      assert.ok(db.submit("", { update: [{ ...box(99), id: "m-0" }] }).success);
      for (let i: number = 1; i < count; ++i)
        assert.equal(read(db, (context) => outer(context, ids[i]!)), (i + 1) * 10);
      assert.equal(read(db, (context) => outer(context, "late")), -10);
      assert.deepEqual(verified, []);
      assert.deepEqual(executed, []);

      // Positive control: the edited model itself invalidates and recomputes.
      assert.equal(read(db, (context) => outer(context, "m-0")), 990);
      assert.deepEqual(executed, ["inner", "outer"]);

      // Positive control: adding a previously absent model invalidates its absent-root scope.
      verified.length = 0;
      executed.length = 0;
      assert.ok(db.submit("", { add: [{ ...box(7), id: "late" }] }).success);
      assert.equal(read(db, (context) => outer(context, "late")), 70);
      assert.deepEqual(executed, ["inner", "outer"]);

      // Editing another tier-2 kind (`part-model`) leaves `index("model")` verified in O(1) without verify.
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), [...ids, "late"]);
      verified.length = 0;
      executed.length = 0;
      assert.ok(db.submit("", { update: [cubeModel("part-a", 0.4)] }).success);
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), [...ids, "late"]);
      assert.deepEqual(verified, []);
      assert.deepEqual(executed, []);

      // Positive control: reordering models invalidates `index("model")`.
      const reordered = [{ ...box(7), id: "late" }, ...ids.map((id, i) => ({ ...box(i === 0 ? 99 : i + 1), id })), cubeModel("part-a", 0.4)];
      assert.ok(db.submit("", reordered).success);
      assert.deepEqual(read(db, (context) => modelOrder(context, "")), ["late", ...ids]);
      assert.deepEqual(executed, ["modelOrder"]);
    } finally {
      db.close();
    }
  });
});
