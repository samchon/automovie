import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieCompilerSharedStore,
  IAutoMovieCompilerStorage,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieHumanInput,
  IAutoMovieModelArchives,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerGenerator } from "../../session";
import { box } from "../test/box";
import { createStorage } from "../test/createStorage";
import { query } from "../test/query";
import { read } from "../test/read";
import { cubeModel } from "../test/saloonRooms";
import { sequence } from "../test/sequence";
import { SHARED_STORE } from "./SHARED_STORE";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { keepResult } from "./keepResult";
import { measureEdges } from "./measureEdges";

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
    const bounded = createSharedStore({ capacity: 108 });
    const array: object = {};
    const steps: readonly (readonly [size: number, alone: number, owner: object])[] = [
      [1, 8, array], [2, 8, array], [3, 4, {}], [3, 2, {}], [4, 0, array], [4, 0, array],
    ];
    // Bytes behind each write. The fourth does not fit any more. The fifth brings nothing but the
    // array, which is there, and takes the 8 bytes of its slot. No slot is left for the sixth.
    const bytes: readonly number[] = steps.map(([size, alone, owner], index) => {
      bounded[SHARED_STORE].write("held", "", `${index}`, { success: true, value: null }, new Map([[owner, 40], [{}, alone]]));
      assert.equal(bounded.size, size, `after write ${index}`);
      return bounded.bytes;
    });
    assert.deepEqual(bytes, [48, 56, 100, 100, 108, 108]);
    // What is stored stays, whatever comes behind it.
    assert.deepEqual(steps.map((_, index) => bounded[SHARED_STORE].read("held", "", `${index}`) !== undefined), [true, true, true, false, true, false]);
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

      // Companion Item 13: mixed rejected replace retains prior valid root with its rejection while valid sibling updates and omitted roots vanish.
      const badBox = { ...box(4), id: "box", illegal: (): void => {} } as unknown as ReturnType<typeof box>;
      const seqNext = sequence("play", "three");
      const mixed = db.submit("", [badBox, seqNext]);
      assert.ok(!mixed.success);
      assert.equal(mixed.errors[0]?.kind, "function");
      const orderAfter = db.bind("", [])<readonly string[], never, readonly string[] | null>(
        {},
        (context) => ({ success: true, value: modelOrder(context, "") }),
      );
      assert.ok(!orderAfter.success);
      assert.deepEqual(orderAfter.value, ["box"]);
      assert.deepEqual(orderAfter.errors.map(({ kind }) => kind), ["function"]);
      const volatileAfter = db.bind("", [])<string, never, string | null>(
        {},
        (context) => ({ success: true, value: volatile(context, "") }),
      );
      assert.ok(!volatileAfter.success);
      assert.equal(volatileAfter.value, "box:three");
      assert.deepEqual(volatileAfter.errors.map(({ kind }) => kind), ["function"]);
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

  test("re-verifies parent when equal-answer child or grandchild swaps dependency trace so archives stay current (#8697)", async (): Promise<void> => {
    const identity = () => ({
      productionDigest: "p",
      compilerDigest: "c",
      runtime: "node",
      platform: "any",
      architecture: "any",
    });
    const open = () => {
      const db = createDatabase({ identity });
      const runs: string[] = [];
      const widthOrOne = db.register<string, number, string>({
        name: "eq.leaf",
        execute: (context, { input }) => {
          runs.push(`leaf:${input}`);
          const shape = context.member("model", input)?.child("parts")?.child(0)?.child("shape")?.value;
          const present = shape !== undefined && typeof shape === "object" && shape !== null && "width" in shape;
          const value = present && typeof (shape as { width: unknown }).width === "number"
            ? (shape as { width: number }).width
            : 1;
          return { success: true, value };
        },
      });
      const mid = db.register<string, number, string>({
        name: "eq.mid",
        execute: (context, { input }) => {
          runs.push(`mid:${input}`);
          return { success: true, value: (widthOrOne(context, { input }).value ?? 0) + 10 };
        },
      });
      const top = db.register<string, number, string>({
        name: "eq.top",
        execute: (context, { input }) => {
          runs.push(`top:${input}`);
          return { success: true, value: (mid(context, { input }).value ?? 0) + 100 };
        },
      });
      const directParent = db.register<string, number, string>({
        name: "eq.direct",
        execute: (context, { input }) => {
          runs.push(`direct:${input}`);
          return { success: true, value: (widthOrOne(context, { input }).value ?? 0) + 50 };
        },
      });
      // Equal-source switch + warning change when child switches between two equal models.
      const sourceSwitch = db.register<string, number, string>({
        name: "eq.switch",
        execute: (context) => {
          runs.push("switch");
          const gate = context.member("sequence", "gate")?.field("name")?.value ?? "a";
          const target = gate === "b" ? "srcB" : "srcA";
          const shape = context.member("model", target)?.child("parts")?.child(0)?.child("shape")?.value;
          const width = shape && typeof shape === "object" && "width" in shape ? Number((shape as { width: number }).width) : 0;
          return {
            success: true,
            value: width,
            ...(gate === "b" && {
              warnings: [{
                domain: "compiler",
                producer: "test",
                kind: "range",
                severity: "warning" as const,
                segments: [],
                path: "" as const,
                sources: [] as const,
                iterations: [] as const,
                value: target,
                expected: "srcA",
                reason: "Switched source",
                fix: "Use srcA",
              }],
            }),
          };
        },
      });
      const switchParent = db.register<string, number, string>({
        name: "eq.switchParent",
        execute: (context) => {
          runs.push("switchParent");
          const res = sourceSwitch(context, { input: "" });
          return {
            success: true,
            value: (res.value ?? 0) * 2,
            ...(res.warnings && { warnings: res.warnings }),
          };
        },
      });
      return { db, runs, widthOrOne, mid, top, directParent, sourceSwitch, switchParent };
    };

    // 1. Direct child and grandchild ABA with equal answer (1 when absent, 1 when present width=1).
    const s1 = open();
    const s2 = open();
    const storageDirect = createStorage();
    const storageGrand = createStorage();
    try {
      assert.equal(read(s1.db, (c) => s1.directParent(c, { input: "ghost" })).value, 51);
      assert.equal(read(s1.db, (c) => s1.top(c, { input: "ghost" })).value, 111);
      // Add ghost with width=1 (same answer 1!), run only leaf so leaf.serial stays equal while leaf.edges changes.
      assert.ok(s1.db.submit("", { add: [{ ...box(1), id: "ghost" }] }).success);
      assert.equal(read(s1.db, (c) => s1.widthOrOne(c, { input: "ghost" })).value, 1);
      // Remove ghost -> forest returns to absent token 0.
      assert.ok(s1.db.submit("", { remove: [{ type: "model", id: "ghost" }] }).success);

      const savedDirect = await keepResult({
        store: s1.db.store,
        identity,
        entry: "",
        segments: [],
        look: () => s1.db.snapshot("") ?? null,
        request: {
          key: ["eq", "direct"],
          run: () => s1.db.bind("", [])({}, (c) => s1.directParent(c, { input: "ghost" })),
        },
        storage: storageDirect,
      });
      assert.ok(savedDirect.success);
      assert.equal(savedDirect.value.value, 51);

      const savedGrand = await keepResult({
        store: s1.db.store,
        identity,
        entry: "",
        segments: [],
        look: () => s1.db.snapshot("") ?? null,
        request: {
          key: ["eq", "grand"],
          run: () => s1.db.bind("", [])({}, (c) => s1.top(c, { input: "ghost" })),
        },
        storage: storageGrand,
      });
      assert.ok(savedGrand.success);
      assert.equal(savedGrand.value.value, 111);

      // Fresh empty session must restore BOTH direct and grandchild archives with ZERO executions.
      const restoredDirect = await keepResult({
        store: s2.db.store,
        identity,
        entry: "",
        segments: [],
        look: () => s2.db.snapshot("") ?? null,
        request: {
          key: ["eq", "direct"],
          run: () => s2.db.bind("", [])({}, (c) => s2.directParent(c, { input: "ghost" })),
        },
        storage: storageDirect,
      });
      assert.ok(restoredDirect.success);
      assert.equal(restoredDirect.value.type, "restored");
      assert.equal(restoredDirect.value.value, 51);

      const restoredGrand = await keepResult({
        store: s2.db.store,
        identity,
        entry: "",
        segments: [],
        look: () => s2.db.snapshot("") ?? null,
        request: {
          key: ["eq", "grand"],
          run: () => s2.db.bind("", [])({}, (c) => s2.top(c, { input: "ghost" })),
        },
        storage: storageGrand,
      });
      assert.ok(restoredGrand.success);
      assert.equal(restoredGrand.value.type, "restored");
      assert.equal(restoredGrand.value.value, 111);
      assert.deepEqual(s2.runs, []);

      // 2. Warning-only change and equal-source switch keep archive and findings exact.
      const s3 = open();
      const s4 = open();
      const storageSwitch = createStorage();
      try {
        const baseDecls = [sequence("gate", "a"), { ...box(4), id: "srcA" }, { ...box(4), id: "srcB" }];
        assert.ok(s3.db.submit("", baseDecls).success);
        const r1 = read(s3.db, (c) => s3.switchParent(c, { input: "" }));
        assert.equal(r1.value, 8);
        assert.deepEqual(r1.warnings ?? [], []);
        // Switch gate to "b" (same numeric value 4, adds warning, switches read from srcA to srcB).
        assert.ok(s3.db.submit("", { update: [sequence("gate", "b")] }).success);
        const r2 = read(s3.db, (c) => s3.switchParent(c, { input: "" }));
        assert.equal(r2.value, 8);
        assert.equal(r2.warnings?.length, 1);
        const savedSw = await keepResult({
          store: s3.db.store,
          identity,
          entry: "",
          segments: [],
          look: () => s3.db.snapshot("") ?? null,
          request: {
            key: ["eq", "switch"],
            run: () => s3.db.bind("", [])({}, (c) => s3.switchParent(c, { input: "" })),
          },
          storage: storageSwitch,
        });
        assert.ok(savedSw.success);
        assert.ok(s4.db.submit("", [sequence("gate", "b"), { ...box(4), id: "srcA" }, { ...box(4), id: "srcB" }]).success);
        const restoredSw = await keepResult({
          store: s4.db.store,
          identity,
          entry: "",
          segments: [],
          look: () => s4.db.snapshot("") ?? null,
          request: {
            key: ["eq", "switch"],
            run: () => s4.db.bind("", [])({}, (c) => s4.switchParent(c, { input: "" })),
          },
          storage: storageSwitch,
        });
        assert.ok(restoredSw.success);
        assert.equal(restoredSw.value.type, "restored");
        assert.equal(restoredSw.value.value, 8);
        assert.equal(restoredSw.warnings?.length, 1);
        assert.deepEqual(s4.runs, []);
      } finally {
        s3.db.close();
        s4.db.close();
      }
    } finally {
      s1.db.close();
      s2.db.close();
    }
  });

  test("covers tier-1 scope validation, 16/17 cap boundary, borrowed graphs, old pins and scope byte charging (#8556)", (): void => {
    const verified: string[] = [];
    const executed: string[] = [];
    const db = createDatabase({
      observe(event) {
        if (event.type === "verify") verified.push(event.name);
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const env = (id: string, entryId: string): IAutoMovieEnvironmentDeclaration => ({
      type: "environment",
      id,
      entries: [{ type: "place", id: entryId } as unknown as IAutoMovieEnvironmentDeclaration["entries"][number]],
    });
    try {
      const envIds = Array.from({ length: 17 }, (_, i) => `env-${i}`);
      assert.ok(db.submit("", envIds.map((id) => env(id, `${id}-p1`))).success);
      const readN = (name: string, n: number) =>
        query(db, name, (context) => {
          let total: number = 0;
          for (let i: number = 0; i < n; ++i)
            total += context.member("environment", `env-${i}`) !== undefined ? 1 : 0;
          return total;
        });
      const q1 = readN("tier1.one", 1);
      const q16 = readN("tier1.sixteen", 16);
      const q17 = readN("tier1.seventeen", 17);

      assert.equal(read(db, (c) => q1(c, "")), 1);
      assert.equal(read(db, (c) => q16(c, "")), 16);
      assert.equal(read(db, (c) => q17(c, "")), 17);

      const rec1 = [...db.store.records.values()].find((r) => r.query.name === "tier1.one")!;
      const rec16 = [...db.store.records.values()].find((r) => r.query.name === "tier1.sixteen")!;
      const rec17 = [...db.store.records.values()].find((r) => r.query.name === "tier1.seventeen")!;
      // 16 distinct entries fit inside MAX_SCOPE_ENTRIES; 17 exceeds it and falls back to ordered verify.
      assert.ok(rec1.scope !== null);
      assert.ok(rec16.scope !== null);
      assert.equal(rec17.scope, null);
      // Scope arrays are charged honestly under the record's "edges" memory owner.
      assert.ok((rec16.owners.edges.get(rec16) ?? 0) > measureEdges(rec16.edges));
      assert.equal(rec17.owners.edges.get(rec17), measureEdges(rec17.edges));

      // Pin old forest before editing env-16.
      const pin = db.pin("");
      try {
        assert.ok(db.submit("", { update: [env("env-16", "env-16-p2")] }).success);
        verified.length = 0;
        executed.length = 0;
        // Tier-1 q1 and q16 skip verify via scopeHolds; q17 falls back to ordered verify (no re-execute since presence unchanged).
        assert.equal(read(db, (c) => q1(c, "")), 1);
        assert.equal(read(db, (c) => q16(c, "")), 16);
        assert.deepEqual(verified, []);
        assert.equal(read(db, (c) => q17(c, "")), 17);
        assert.deepEqual(verified, ["tier1.seventeen"]);
        assert.deepEqual(executed, []);

        // Positive control: editing env-0 invalidates q1 (re-runs).
        assert.ok(db.submit("", { remove: [{ type: "environment", id: "env-0" }] }).success);
        assert.equal(read(db, (c) => q1(c, "")), 0);
        // Old pin still sees env-0 present (1) cleanly.
        const pinnedRes = db.bind(pin, [])({}, (c) => ({ success: true, value: q1(c, "") }));
        assert.ok(pinnedRes.success);
        assert.equal(pinnedRes.value, 1);

        // Borrowed overlay query keeps scope === null so overlay semantics stay exact.
        const overlayRes = db.bind("", [env("env-0", "local")])({}, (c) => ({
          success: true,
          value: q1(c, ""),
        }));
        assert.ok(overlayRes.success);
        assert.equal(overlayRes.value, 1);
      } finally {
        pin.release();
      }
    } finally {
      db.close();
    }
  });

  test("isolates nested context.request direct providers, preserves prototype getters and detects non-enumerable factories (#8698/#8699/#8700)", (): void => {
    const shared = AutoMovieCompiler.createSharedStore({
      version: "v1",
      capacity: 1024 * 1024,
    });
    const innerInput = { type: "inner-kind", id: "i1" } as unknown as IAutoMovieHumanInput;
    const outerInput = { type: "outer-kind", id: "o1" } as unknown as IAutoMovieHumanInput;
    const extent = (x: number) => ({
      min: { x: 0, y: 0, z: 0 },
      max: { x, y: 1, z: 1 },
    });

    // Shared unversioned outer generator whose registered query calls context.request.model.product.
    const outerGen: IAutoMovieCompilerGenerator = {
      products: { "outer-kind": ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
      install: (registry) => {
        const ask = registry.register<string, ReturnType<typeof extent>, "unsupported">({
          name: "outer.extent",
          execute: (context) => {
            const inner = context.request!.model.product(innerInput, { type: "restExtent" });
            if (!inner.success) {
              return {
                success: false,
                value: null,
                errors: inner.errors.map((e) => ({
                  domain: e.domain,
                  producer: e.producer,
                  kind: "unsupported" as const,
                  severity: "error" as const,
                  segments: [],
                  path: "" as const,
                  sources: [] as const,
                  iterations: [] as const,
                  value: typeof e.value === "string" || typeof e.value === "number" || typeof e.value === "boolean" ? e.value : null,
                  expected: e.expected,
                  reason: e.reason,
                  fix: e.fix,
                })),
              };
            }
            return {
              success: true,
              value: inner.value as ReturnType<typeof extent>,
              ...(inner.warnings && {
                warnings: inner.warnings.map((w) => ({
                  domain: w.domain,
                  producer: w.producer,
                  kind: "unsupported" as const,
                  severity: "warning" as const,
                  segments: [],
                  path: "" as const,
                  sources: [] as const,
                  iterations: [] as const,
                  value: typeof w.value === "string" || typeof w.value === "number" || typeof w.value === "boolean" ? w.value : null,
                  expected: w.expected,
                  reason: w.reason,
                  fix: w.fix,
                })),
              }),
            };
          },
        });
        return (request) => ({
          product: () => request.run({}, (context) => ask(context, { input: "o1" })) as never,
        });
      },
    };

    const makeDirectInner = (x: number, warn?: string): IAutoMovieCompilerGenerator => ({
      products: { "inner-kind": ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
      install: () => () => ({
        product: (() => ({
          success: true,
          value: extent(x),
          ...(warn && {
            warnings: [{
              domain: "compiler",
              producer: "inner",
              kind: "range",
              severity: "warning",
              segments: [],
              sources: [],
              value: x,
              expected: "default",
              reason: warn,
              fix: "none",
            }],
          }),
        })) as never,
      }),
    });

    // #8698: Test both arrival orders (6->9 and 9->6), missing provider, warnings, declaration-reading provider,
    // AND positive control proving an independent pure query in AutoMovieCompiler still reuses across sessions.
    const pureInput = { type: "pure-kind", id: "pure1" } as unknown as IAutoMovieHumanInput;
    const pureEvents: string[] = [];
    const pureGen: IAutoMovieCompilerGenerator = {
      version: "pure-v1",
      products: { "pure-kind": ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
      install: (registry) => {
        const ask = registry.register<string, ReturnType<typeof extent>, never>({
          name: "pure.extent",
          execute: () => ({ success: true, value: extent(77) }),
        });
        return (request) => ({
          product: () => request.run({}, (context) => ask(context, { input: "pure1" })) as never,
        });
      },
    };
    for (const [firstX, secondX] of [[6, 9], [9, 6]] as const) {
      pureEvents.length = 0;
      const roundStore = AutoMovieCompiler.createSharedStore({ version: `r-${firstX}`, capacity: 1024 * 1024 });
      const observePure = (event: { readonly name: string; readonly type: string }): void => {
        if (event.name === "pure.extent" && (event.type === "execute" || event.type === "reuse"))
          pureEvents.push(event.type);
      };
      using c1 = new AutoMovieCompiler({ shared: roundStore, observe: observePure, generators: [pureGen, outerGen, makeDirectInner(firstX, `w-${firstX}`)] });
      using c2 = new AutoMovieCompiler({ shared: roundStore, observe: observePure, generators: [pureGen, outerGen, makeDirectInner(secondX, `w-${secondX}`)] });
      using cMissing = new AutoMovieCompiler({ shared: roundStore, generators: [outerGen] });
      const declInner: IAutoMovieCompilerGenerator = {
        products: { "inner-kind": ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
        install: () => (req) => ({
          product: (() =>
            req.run({}, (context) => {
              const name = context.member("sequence", "s1")?.field("name")?.value;
              return { success: true, value: extent(Number(name ?? 0)) };
            })) as never,
        }),
      };
      using cDecl = new AutoMovieCompiler({ shared: roundStore, generators: [outerGen, declInner] });
      try {
        assert.ok(cDecl.replace([sequence("s1", "12")]).success);
        const p1 = c1.model.product(pureInput, { type: "restExtent" });
        const p2 = c2.model.product(pureInput, { type: "restExtent" });
        assert.ok(p1.success && p2.success);
        assert.equal(p1.value.max.x, 77);
        assert.equal(p2.value.max.x, 77);
        assert.deepEqual(pureEvents, ["execute", "reuse"]);
        const r1 = c1.model.product(outerInput, { type: "restExtent" });
        const r2 = c2.model.product(outerInput, { type: "restExtent" });
        const rMissing = cMissing.model.product(outerInput, { type: "restExtent" });
        const rDecl = cDecl.model.product(outerInput, { type: "restExtent" });
        assert.ok(r1.success && r2.success && rDecl.success);
        assert.equal(r1.value.max.x, firstX);
        assert.equal(r1.warnings?.[0]?.reason, `w-${firstX}`);
        assert.equal(r2.value.max.x, secondX);
        assert.equal(r2.warnings?.[0]?.reason, `w-${secondX}`);
        assert.equal(rMissing.success, false);
        assert.equal(rDecl.value.max.x, 12);
      } finally {
        roundStore.close();
      }
    }

    // #8699: Class-based generator with prototype `get products()` and `get archives()` across shared, none, capacity 0, closed.
    class ProtoGenerator implements IAutoMovieCompilerGenerator {
      readonly #x: number;
      constructor(x: number) {
        this.#x = x;
      }
      get products(): IAutoMovieCompilerGenerator["products"] {
        return { "proto-kind": ["restExtent"] } as IAutoMovieCompilerGenerator["products"];
      }
      get archives(): readonly (keyof IAutoMovieModelArchives)[] {
        return [];
      }
      install(): ReturnType<IAutoMovieCompilerGenerator["install"]> {
        const value = extent(this.#x);
        const product: IAutoMovieCompilerModelProvider.IView["product"] = (() => ({
          success: true,
          value,
        })) as never;
        return () => ({ product });
      }
    }
    const protoInput = { type: "proto-kind", id: "p1" } as unknown as IAutoMovieHumanInput;
    const zeroStore = AutoMovieCompiler.createSharedStore({ capacity: 0 });
    const closedStore = AutoMovieCompiler.createSharedStore({ capacity: 1024 });
    closedStore.close();
    try {
      for (const store of [shared, undefined, zeroStore, closedStore]) {
        const gen = new ProtoGenerator(42);
        using compiler = new AutoMovieCompiler(
          store !== undefined ? { shared: store, generators: [gen] } : { generators: [gen] },
        );
        const res = compiler.model.product(protoInput, { type: "restExtent" });
        assert.ok(res.success);
        assert.equal(res.value.max.x, 42);
      }
    } finally {
      zeroStore.close();
      closedStore.close();
    }

    // #8700: Non-enumerable own `prepare` function stays isolated, and `modelFactories` is traversed once (not twice).
    type HumanFactory = NonNullable<NonNullable<AutoMovieCompiler.IProps["modelFactories"]>["human"]>;
    type StudioFactory = NonNullable<NonNullable<HumanFactory["ears"]>["studio"]>;
    const makeHiddenFactory = (
      prepare: StudioFactory["prepare"],
      reads?: { count: number },
    ): NonNullable<AutoMovieCompiler.IProps["modelFactories"]> => {
      const studio: StudioFactory = Object.defineProperty(
        { revision: "same", outline: false } as StudioFactory,
        "prepare",
        { value: prepare, enumerable: false, configurable: true },
      );
      const factories: NonNullable<AutoMovieCompiler.IProps["modelFactories"]> = {
        human: { ears: { studio } },
      };
      if (reads === undefined) return factories;
      return new Proxy(factories, {
        ownKeys(target) {
          ++reads.count;
          return Reflect.ownKeys(target);
        },
      });
    };
    const prep1 = (): never => assert.fail("unused1");
    const prep2 = (): never => assert.fail("unused2");
    const f1 = makeHiddenFactory(prep1);
    const f2 = makeHiddenFactory(prep2);
    const dbF1 = createDatabase({ shared, modelFactories: f1 });
    const dbF2 = createDatabase({ shared, modelFactories: f2 });
    const factoryRuns: string[] = [];
    try {
      const q1 = dbF1.register<string, string, never>({
        name: "hidden.factory",
        execute: () => {
          factoryRuns.push("f1");
          return { success: true, value: "f1" };
        },
      });
      const q2 = dbF2.register<string, string, never>({
        name: "hidden.factory",
        execute: () => {
          factoryRuns.push("f2");
          return { success: true, value: "f2" };
        },
      });
      assert.equal(read(dbF1, (c) => q1(c, { input: "k" })).value, "f1");
      assert.equal(read(dbF2, (c) => q2(c, { input: "k" })).value, "f2");
      assert.deepEqual(factoryRuns, ["f1", "f2"]);

      // Single traversal proof: opening AutoMovieCompiler does 0 traversals in createStore,
      // and installing `model` does 1 traversal in productionServices (never 2).
      const reads = { count: 0 };
      using session = new AutoMovieCompiler({
        shared,
        modelFactories: makeHiddenFactory(prep1, reads),
      });
      assert.equal(reads.count, 0);
      session.model.product(protoInput, { type: "restExtent" });
      assert.equal(reads.count, 1);
    } finally {
      dbF1.close();
      dbF2.close();
      shared.close();
    }
  });
});
