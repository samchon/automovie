import assert from "node:assert/strict";
import { test } from "vitest";

import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { createUsePlan } from "./createUsePlan";
import { measureEdges } from "./measureEdges";
import { releaseRecord } from "./releaseRecord";
import { TRACE_PROJECTION } from "./TRACE_PROJECTION";

test.each([0, 1, Infinity])("admission findings follow direct and planned reads at capacity %s", (capacity) => {
  const db = createDatabase({ capacity });
  try {
    const a = sequence("a", "A");
    const b = sequence("b", "B");
    assert.ok(db.submit("", [a, b]).success);
    const label = query(db, "label", (context, id) =>
      context.member("sequence", id)?.field("name")?.value);
    const plan = createUsePlan({ entries: [{ query: "label", uses: 1 }] });
    const live = db.bind("", []).withPlan(plan);
    function ask(binding: typeof live) {
      return binding.trace(() => binding<string, never, string>({}, (context) => ({
        success: true,
        value: String(label(context, "a")) + context.member("sequence", "b")?.field("name")?.value,
      })));
    }
    const original = ask(live);
    assert.deepEqual(original.value, { success: true, value: "AB" });
    assert.ok(original.dependency.complete);
    const update = [b, a].map((item) => ({ ...item, extra: Symbol(item.id) }));
    const refused = db.submit("", { update });
    assert.ok(!refused.success);
    assert.equal(refused.errors.length, 2);
    const pin = db.pin("");
    try {
      const expected = {
        value: { success: false, value: "AB", errors: [...refused.errors].reverse() },
        dependency: { complete: false, digest: null },
      };
      assert.deepEqual(ask(live), expected);
      assert.deepEqual(ask(db.bind("", [])), expected);
      assert.ok(db.submit("", { update: [a, b] }).success);
      assert.deepEqual(ask(live), original);
      assert.deepEqual(ask(db.bind(pin, []).withPlan(plan)), expected);
    } finally {
      pin.release();
    }
    if (capacity < 2) assert.equal(db.memory().retained, 0);
  } finally {
    db.close();
  }
});

test.each([0, Infinity])("nested overlay refusals follow the selected child at capacity %s", (capacity) => {
  const db = createDatabase({ capacity });
  try {
    const inner = db.bind("", []);
    const bad = sequence("a", "A", { file: "bad.ts", line: 0, column: 1 });
    const valid = sequence("a", "A");
    const label = query(db, "label", (context, id) => context.member("sequence", id)?.field("name")?.value);
    const select = query(db, "select", (context) => {
      const local = context.member("sequence", "selector")?.field("name")?.value === "bad" ? bad : valid;
      const result = inner({ local }, (nested) => ({
        success: true, value: label(nested, "a"),
      }));
      assert.ok(result.success);
      return result.value;
    });
    const parent = query(db, "parent", (context) => select(context, ""));
    const outer = inner.withPlan(createUsePlan({ entries: [{ query: "parent", uses: 1 }] }));
    for (const name of ["good", "bad", "bad", "good"]) {
      assert.ok(db.submit("", [sequence("selector", name)]).success);
      const observed = outer.trace(() => outer({}, (context) => ({
        success: true, value: parent(context, ""),
      })));
      assert.equal(observed.value.value, "A");
      if (name === "bad") {
        assert.ok(!observed.value.success);
        assert.deepEqual(observed.value.errors.map(({ kind, segments }) => [kind, segments]), [["range", ["location"]]]);
        assert.deepEqual(observed.dependency, { complete: false, digest: null });
      } else {
        assert.ok(observed.value.success);
        assert.ok(observed.dependency.complete);
      }
    }
  } finally {
    db.close();
  }
});

test("a released pin invalidates its enclosing trace even after the last read", () => {
  const db = createDatabase();
  try {
    assert.ok(db.submit("", [sequence("a", "A")]).success);
    const pin = db.pin("");
    const held = db.bind(pin, []);
    const live = db.bind("", []);
    const label = query(db, "label", (context, id) => context.member("sequence", id)?.field("name")?.value);
    const ask = (view: typeof live) => view({}, (context) => ({
      success: true, value: label(context, "a"),
    })).value;
    const before = held.trace(() => ask(held));
    assert.ok(before.dependency.complete);
    assert.ok(db.submit("", [sequence("a", "B")]).success);
    assert.deepEqual(held.trace(() => ask(held)), before);
    const current = live.trace(() => ask(live));
    assert.equal(current.value, "B");
    assert.ok(current.dependency.complete);
    assert.notEqual(current.dependency.digest, before.dependency.digest);
    const outer = live.trace(() => held.trace(() => {
      const value = ask(held);
      pin.release();
      return value;
    }));
    const incomplete = { complete: false, digest: null };
    assert.deepEqual(outer, {
      value: { value: "A", dependency: incomplete }, dependency: incomplete,
    });
    assert.deepEqual(live.trace(() => ask(live)), current);
    assert.equal(db.memory().snapshots, 0);
  } finally {
    db.close();
  }
});

test.each([0, 1, Infinity])("a trace subscriber follows changed evidence behind an equal answer at capacity %s", (capacity) => {
  const db = createDatabase({ capacity });
  try {
    const a = sequence("a", "A");
    const b = sequence("b", "B");
    assert.ok(db.submit("", [a, b]).success);
    const binding = db.bind("", []);
    const length = query(db, "length", (context, id) =>
      context.member("sequence", id)?.field("name")?.value?.length);
    const select = query(db, "select", (context, id) => length(context, id));
    let calls = 0;
    const subscribe = query(db, "subscribe", (context, id) => {
      ++calls;
      return binding.trace(() => select(context, id));
    });
    const frame = query(db, "frame", (context, id) => subscribe(context, id));
    const ask = () => binding.trace(() => binding({}, (context) => ({
      success: true, value: frame(context, "a"),
    })));
    const first = ask();
    assert.ok(first.value.success && first.value.value.dependency.complete);
    assert.equal(first.value.value.value, 1);
    assert.ok(first.dependency.complete);
    assert.deepEqual(ask(), first);
    assert.ok(db.submit("", { update: [sequence("b", "different")] }).success);
    assert.deepEqual(ask(), first);
    if (capacity === Infinity) assert.equal(calls, 1);

    const next = sequence("a", "Z");
    assert.ok(db.submit("", { update: [next] }).success);
    // A separate consumer can update the child before the subscriber validates it.
    const direct = binding.trace(() => read(db, (context) => select(context, "a")));
    assert.equal(direct.value, 1);
    assert.ok(direct.dependency.complete);
    assert.notEqual(direct.dependency.digest, first.value.value.dependency.digest);
    const changed = ask();
    assert.deepEqual(changed.value, { success: true, value: direct });
    assert.ok(changed.dependency.complete);
    assert.notEqual(changed.dependency.digest, first.dependency.digest);
    assert.deepEqual(ask(), changed);

    const invalid = { ...next, invalid: Symbol("bad") };
    const refused = db.submit("", { update: [invalid] });
    assert.ok(!refused.success);
    const incomplete = { complete: false, digest: null };
    const expected = {
      value: { success: false, value: { value: 1, dependency: incomplete }, errors: refused.errors },
      dependency: incomplete,
    };
    assert.deepEqual(ask(), expected);
    assert.deepEqual(ask(), expected);
    assert.ok(db.submit("", { update: [next] }).success);
    assert.deepEqual(ask(), changed);
    assert.ok(db.submit("", { update: [a] }).success);
    assert.deepEqual(ask(), first);
  } finally {
    db.close();
  }
});

test("nested traces see a refusal before publication, including repeated reads and absent children", () => {
  const db = createDatabase();
  try {
    const a = sequence("a", "A");
    const b = sequence("b", "B");
    assert.ok(db.submit("", [a, b]).success);
    const invalid = { ...a, invalid: Symbol("refused") };
    const refused = db.submit("", { update: [invalid] });
    assert.ok(!refused.success);
    const binding = db.bind("", []);
    const label = query(db, "label", (context, id) => context.member("sequence", id)?.field("name")?.value);
    const incomplete = { complete: false, digest: null };
    const scope = [{ type: "sequence", id: "a" }];
    const direct = binding({}, (context) => {
      const member = context.member("sequence", "a")!;
      const name = member.field("name")!;
      for (const read of [
        () => member.id,
        () => {
          assert.ok(member.digest);
          return member.digest();
        },
        () => name.value,
        () => context.member("sequence", "a"), () => context.index("sequence"),
        () => context.member("scene", "missing", scope), () => context.index("scene", scope),
        () => label(context, "a"), () => label(context, "a"),
      ]) assert.deepEqual(binding.trace(() => read()).dependency, incomplete);
      assert.ok(binding.trace(() => label(context, "b")).dependency.complete);
      return { success: true, value: "done" };
    });
    assert.deepEqual(direct, { success: false, value: "done", errors: refused.errors });
    const missed = binding.trace(() => binding({}, (context) => ({
      success: true, value: context.index("scene", scope).length,
    })));
    assert.deepEqual(missed, {
      value: { success: false, value: 0, errors: refused.errors }, dependency: incomplete,
    });
    const caught = binding.trace(() => {
      assert.throws(() => binding({}, (context) => {
        context.member("sequence", "a");
        throw new Error("after the read");
      }), /after the read/);
    });
    assert.deepEqual(caught.dependency, incomplete);
  } finally {
    db.close();
  }
});

test("named selectors and literal fields have distinct record dependencies", () => {
  function capture(named: boolean) {
    const db = createDatabase();
    try {
      assert.ok(db.submit("", [sequence("a")]).success);
      const probe = query(db, "probe", (context, id) => {
        const entries = context.member("sequence", id)!.child("entries")!;
        return (named ? entries.named("x") : entries.child("#x" as never)) !== undefined;
      });
      const traced = db.bind("", []).trace(() => read(db, (context) => probe(context, "a")));
      assert.equal(traced.value, false);
      assert.ok(traced.dependency.complete);
      return traced.dependency.digest;
    } finally {
      db.close();
    }
  }
  assert.notEqual(capture(true), capture(false));
});

test.each([0, 1, Infinity])("a cached recovery keeps the failed child's input reads at capacity %s", (capacity) => {
  const db = createDatabase({ capacity });
  try {
    const label = query(db, "label", (context, id) => context.member("sequence", id)?.field("name")?.value);
    const probe = query(db, "maybe", (context, id) => {
      const name = label(context, id);
      if (name === "bad") throw new Error(name);
      return String(name);
    });
    const recover = query(db, "recover", (context, id) => {
      try {
        return probe(context, id);
      } catch (error) {
        if (!(error instanceof Error && error.message === "bad")) throw error;
        return "fallback";
      }
    });
    const bind = db.bind("", []);
    const ask = () => bind.trace(() => read(db, (context) => recover(context, "a")));
    assert.ok(db.submit("", [sequence("a", "bad")]).success);
    for (let i = 0; i < 2; ++i)
      assert.deepEqual(ask(), { value: "fallback", dependency: { complete: false, digest: null } });
    assert.ok(db.submit("", [sequence("a", "good")]).success);
    const repaired = ask();
    assert.equal(repaired.value, "good");
    assert.ok(repaired.dependency.complete);
    assert.deepEqual(ask(), repaired);
  } finally {
    db.close();
  }
});

test("a caught query failure cannot certify the reads of its discarded frame", () => {
  const db = createDatabase();
  try {
    assert.ok(db.submit("", [sequence("a", "A")]).success);
    const probe = query(db, "throw", (context, id) => {
      throw new Error(String(context.member("sequence", id)?.field("name")?.value));
    });
    const binding = db.bind("", []);
    const result = binding.trace(() => {
      assert.throws(() => read(db, (context) => probe(context, "a")), /^Error: A$/u);
      return "caught";
    });
    assert.deepEqual(result, { value: "caught", dependency: { complete: false, digest: null } });
  } finally {
    db.close();
  }
});

test("a bundle change after the final read invalidates the inner and outer trace", () => {
  let compilerDigest = "first";
  const db = createDatabase({ identity: () => ({
    compilerDigest, productionDigest: "input", runtime: "node", platform: "test", architecture: "test",
  }) });
  try {
    const names = labels(db);
    names.submit("A");
    const binding = db.bind("", []);
    const result = binding.trace(() => binding.trace(() => {
      const value = names.get();
      compilerDigest = "second";
      return value;
    }));
    assert.equal(result.value.value, "A");
    assert.deepEqual(result.value.dependency, { complete: false, digest: null });
    assert.deepEqual(result.dependency, result.value.dependency);
    assert.ok(db.signal.aborted);
  } finally {
    db.close();
  }
});

test("only a repeated source read can disappear behind a report projection", () => {
  function capture(mode: "direct" | "once" | "repeat" | "extra" | "loan", other: string) {
    const db = createDatabase();
    try {
      assert.ok(db.submit("", [sequence("a", "A"), sequence("b", other)]).success);
      const length = query(db, "length", (context, id) =>
        String(context.member("sequence", id)?.field("name")?.value).length);
      const fixed = query(db, "fixed", (_, id) => id.length);
      const report = query(db, "report", (context, id) => length(context, id));
      const wrapper = db.register<string, number, never>({
        name: "bundle",
        identity: Object.assign((id: string) => id, {
          [TRACE_PROJECTION]: { reader: "consumer", source: "report" },
        }),
        execute(context, { input }) {
          const value = report(context, input);
          if (mode === "repeat") length(context, input);
          if (mode === "extra") length(context, "b");
          if (mode === "loan") fixed(context, input);
          return { success: true, value };
        },
      });
      const consumer = query(db, "consumer", (context, id) =>
        mode === "direct" ? report(context, id) : wrapper(context, { input: id }).value);
      const answer = db.bind("", []).trace(() => read(db, (context) => consumer(context, "a")));
      assert.equal(answer.value, 1);
      assert.ok(answer.dependency.complete);
      return answer.dependency.digest;
    } finally {
      db.close();
    }
  }
  const direct = capture("direct", "B");
  assert.equal(capture("once", "B"), direct);
  assert.equal(capture("repeat", "B"), direct);
  assert.notEqual(capture("loan", "B"), direct);
  assert.notEqual(capture("extra", "B"), direct);
  assert.notEqual(capture("extra", "B"), capture("extra", "C"));
});

test.each([false, true])("shared invariants preserve loan coverage (traced first: %s)", (observed) => {
  const shared = createSharedStore();
  let runs = 0;
  function take(trace: boolean) {
    const db = createDatabase({ shared });
    try {
      assert.ok(db.submit("", []).success);
      const size = query(db, "size", (_, id) => id.length);
      const caller = query(db, "outer", (context, id) => {
        ++runs;
        return size(context, id);
      });
      const ask = () => read(db, (context) => caller(context, "xyz"));
      return trace ? db.bind("", []).trace(ask) : { value: ask(), dependency: null };
    } finally {
      db.close();
    }
  }
  try {
    const first = take(observed);
    const reused = take(true);
    assert.equal(runs, 1);
    assert.equal(reused.value, 3);
    if (observed) {
      assert.ok(first.dependency?.complete);
      assert.deepEqual(reused, first);
    } else assert.deepEqual(reused.dependency, { complete: false, digest: null });
  } finally {
    shared.close();
  }
});

test.each([8, 16])("sharing %i invariant reads charges one digest or leaves the parent out", (count) => {
  const keys = Array.from({ length: count }, (_, i) => String(i).padStart(2, "0"));
  function inspect(capacity: number, observed: boolean) {
    const shared = createSharedStore({ capacity });
    let children = 0;
    let parents = 0;
    function take() {
      const db = createDatabase({ shared, capacity: 0 });
      try {
        assert.ok(db.submit("", []).success);
        const size = query(db, "size", (_, id) => {
          ++children;
          return id.length;
        });
        const total = query(db, "total", (context) => {
          ++parents;
          return keys.reduce((sum, key) => sum + size(context, key), 0);
        });
        const ask = () => read(db, (context) => total(context, "all"));
        return observed ? db.bind("", []).trace(ask) : { value: ask(), dependency: null };
      } finally {
        db.close();
      }
    }
    try {
      const first = take();
      const { bytes, size } = shared;
      assert.equal(first.value, 2 * count);
      if (observed) assert.ok(first.dependency?.complete && first.dependency.digest);
      assert.deepEqual(take(), first);
      assert.equal(shared.bytes, bytes);
      assert.equal(shared.size, size);
      return { bytes, size, parents, children, dependency: first.dependency };
    } finally {
      shared.close();
      assert.equal(shared.bytes, 0);
      assert.equal(shared.size, 0);
    }
  }
  const bare = inspect(Infinity, false);
  assert.equal(bare.size, count + 1);
  const fit = bare.bytes + 2 * ("sha256:".length + 64);
  const full = inspect(fit, true);
  assert.equal(full.bytes, fit);
  assert.equal(full.size, count + 1);
  assert.equal(full.children, count);
  assert.equal(full.parents, 1);
  const short = inspect(fit - 1, true);
  // Each answer is a number with the same empty findings.
  const childBytes = bare.bytes / (count + 1);
  assert.deepEqual(short, { ...full, size: count, bytes: count * childBytes, parents: 2 });
  for (const capacity of [0, 1])
    assert.deepEqual(inspect(capacity, true), {
      bytes: 0, size: 0, parents: 2, children: 2 * count, dependency: full.dependency,
    });
});

test.each([8, 16])("a shared total keeps the trace after its %i planned buffers are released", (count) => {
  function inspect(capacity: number, planned: boolean, last: string) {
    // The scalar answers fit together. Even one source buffer cannot fit.
    const shared = createSharedStore({ capacity: 4095 });
    const db = createDatabase({ capacity, shared });
    const plan = planned ? createUsePlan({ entries: [
      { query: "buffer", uses: 1 },
      { query: "length", uses: 1 },
    ] }) : undefined;
    const binding = db.bind("", []).withPlan(plan);
    let live = 0;
    let runs = 0;
    try {
      assert.ok(db.submit("", []).success);
      const buffer = query(db, "buffer", (_, id) => {
        ++runs;
        return new Uint8Array(4096).fill(id.length);
      });
      const length = query(db, "length", (context, id) =>
        buffer(context, id === "0" ? last : id).byteLength);
      const total = query(db, "total", (context) => {
        let bytes = 0;
        for (let i = 0; i < count; ++i) bytes += length(context, String(i));
        for (const record of db.store.records.values())
          if (record.answer?.value instanceof Uint8Array) live += record.answer.value.byteLength;
        return bytes;
      });
      const result = binding.trace(() => binding<number, never>({}, (context) => ({
        success: true, value: total(context, "all"),
      })));
      assert.equal(runs, count);
      assert.equal(live, planned ? 0 : count * 4096);
      assert.ok(result.value.success && result.dependency.complete && result.dependency.digest);
      assert.equal(result.value.value, count * 4096);
      assert.equal(shared.size, count + 1);
      db.close();
      const next = createDatabase({ capacity, shared });
      try {
        assert.ok(next.submit("", []).success);
        const reuse = query(next, "total", () => assert.fail("The shared total must be reusable"));
        const again = next.bind("", []).trace(() => read(next, (context) => reuse(context, "all")));
        assert.equal(again.value, result.value.value);
        assert.deepEqual(again.dependency, result.dependency);
      } finally {
        next.close();
      }
      return result.dependency;
    } finally {
      db.close();
      shared.close();
    }
  }
  const direct = inspect(Infinity, false, "a");
  const changed = inspect(Infinity, false, "b");
  assert.notDeepEqual(direct, changed);
  for (const capacity of [0, 1]) {
    assert.deepEqual(inspect(capacity, true, "a"), direct);
    assert.deepEqual(inspect(capacity, true, "b"), changed);
  }
});

test.each([false, true])("an evicted invariant cannot disappear from a retained parent (observed first: %s)", (observed) => {
  const db = createDatabase();
  try {
    const child = query(db, "constant", (_, id) => id.length);
    const parent = query(db, "nameAndConstant", (context, id) =>
      [context.member("sequence", id)?.field("name")?.value, child(context, "key")]);
    const ask = () => read(db, (context) => parent(context, "x"));
    const bind = db.bind("", []);
    assert.ok(db.submit("", [sequence("x", "A")]).success);
    const first = observed ? bind.trace(ask) : { value: ask(), dependency: null };
    assert.deepEqual(first.value, ["A", 3]);
    const loan = [...db.store.records.values()].find((row) => row.query.name === "constant")!;
    assert.equal(loan.lenders?.size, 1);
    assert.equal(!!loan.depCache, observed);
    const parentRecord = [...loan.lenders!.keys()][0]!;
    const base = measureEdges(parentRecord.edges, parentRecord.scope);
    const digestBytes = 2 * ("sha256:".length + 64);
    // Observing seals the loan and caches a separate dependency with
    // stamp, trace, invariance, completeness and a digest reference.
    const bytes = observed ? 2 * digestBytes + 5 * 8 : 0;
    assert.equal(!!parentRecord.depCache, observed);
    assert.equal(!!parentRecord.loanTrace, observed);
    assert.equal(parentRecord.owners.edges.get(parentRecord), base + bytes + 3 * 8);
    releaseRecord(db.store, loan);
    assert.equal(parentRecord.owners.edges.get(parentRecord), base + bytes);
    assert.equal(loan.lenders, undefined);
    assert.equal(parentRecord.lent.length, 0);
    assert.equal(loan.key.input, undefined);
    assert.equal(loan.answer, null);
    assert.ok(db.submit("", [sequence("x", "A"), sequence("other", "Z")]).success);
    const again = bind.trace(ask);
    assert.deepEqual(again.value, first.value);
    if (observed) assert.deepEqual(again.dependency, first.dependency);
    else assert.deepEqual(again.dependency, { complete: false, digest: null });
    assert.ok(db.submit("", [sequence("x", "B")]).success);
    const changed = bind.trace(ask);
    assert.ok(changed.dependency.complete);
    assert.deepEqual(changed.value, ["B", 3]);
    assert.notDeepEqual(changed.dependency, first.dependency);
  } finally {
    db.close();
  }
});

function labels(db: IDatabase) {
  const label = query(db, "label", (context, id) =>
    context.member("sequence", id)?.field("name")?.value);
  return {
    submit(name: string) {
      assert.ok(db.submit("", [sequence("x", name)]).success);
    },
    get: () => read(db, (context) => label(context, "x")),
  };
}

test.each([0, 1])("evicting a label at capacity %i preserves the dependency that supplied it", (capacity) => {
  const inspect = (db: IDatabase, evicted: boolean) => {
    try {
      const names = labels(db);
      const binding = db.bind("", []);
      return ["A", "B", "A", "A"].map((name) => {
        names.submit(name);
        const { value, dependency } = binding.trace(names.get);
        assert.equal(value, name);
        if (evicted) {
          assert.equal(db.memory().retained, 0);
          assert.equal(db.store.records.size, 0);
        }
        assert.ok(dependency.complete && dependency.digest !== null);
        return dependency.digest;
      });
    } finally {
      db.close();
    }
  };
  const retained = inspect(createDatabase(), false);
  assert.notEqual(retained[0], retained[1]);
  assert.equal(retained[2], retained[0]);
  assert.equal(retained[3], retained[0]);
  assert.deepEqual(inspect(createDatabase({ capacity }), true), retained);
});

test.each(["member", "query"] as const)("a later unrelated %s read cannot renew an edited input", (mode) => {
  const db = createDatabase();
  try {
    const binding = db.bind("", []);
    const label = query(db, "label", (context, id) => context.member("sequence", id)?.field("name")?.value);
    const ask = (id: string) => read(db, (context) => mode === "query"
      ? label(context, id) : context.member("sequence", id)?.field("name")?.value);
    const change = (name: string) => assert.ok(db.submit("", [sequence("a", name), sequence("b", "B")]).success);
    const incomplete = { complete: false, digest: null };
    change("A");
    const stale = binding.trace(() => {
      assert.equal(ask("a"), "A");
      change("Z");
      return binding.trace(() => ask("b"));
    });
    assert.equal(stale.value.value, "B");
    assert.ok(stale.value.dependency.complete);
    assert.deepEqual(stale.dependency, incomplete);
    const last = binding.trace(() => {
      assert.equal(ask("a"), "Z");
      change("A");
    });
    assert.deepEqual(last.dependency, incomplete);
    const renewed = binding.trace(() => {
      assert.equal(ask("a"), "A");
      change("Z");
      return binding.trace(() => ask("a"));
    });
    assert.equal(renewed.value.value, "Z");
    assert.ok(renewed.dependency.complete && renewed.value.dependency.complete);
    assert.notEqual(renewed.dependency.digest, renewed.value.dependency.digest);
  } finally {
    db.close();
  }
});

test.each(["direct", "nested", "caught"])("a %s read before an edit cannot disappear from a complete trace", (mode) => {
  const db = createDatabase();
  try {
    const names = labels(db);
    names.submit("A");
    const binding = db.bind("", []);
    const mixed = binding.trace(() => {
      const first = () => assert.equal(names.get(), "A");
      if (mode === "direct") first();
      else if (mode === "nested") binding.trace(first);
      else {
        const stop = new Error("after reading A");
        assert.throws(() => binding.trace(() => {
          first();
          throw stop;
        }), (error) => error === stop);
      }
      names.submit("Z");
      return names.get();
    });
    assert.equal(mixed.value, "Z");
    const latest = binding.trace(() => [names.get(), names.get()]);
    assert.deepEqual(latest.value, ["Z", "Z"]);
    assert.ok(latest.dependency.complete);
    if (mixed.dependency.complete) assert.notEqual(mixed.dependency.digest, latest.dependency.digest);
    else assert.equal(mixed.dependency.digest, null);
  } finally {
    db.close();
  }
});

test.each([8, 16])("a parent with %i equal child values retains the names it read after eviction", (count) => {
  function inspect(capacity: number) {
    const db = createDatabase({ capacity });
    try {
      let visits = 0;
      const length = query(db, "length", (context, id) => {
        ++visits;
        return String(context.member("sequence", id)?.field("name")?.value).length;
      });
      const ids = Array.from({ length: count }, (_, i) => "line-" + i);
      const total = query(db, "total", (context) =>
        ids.reduce((sum, id) => sum + length(context, id), 0));
      const binding = db.bind("", []);
      const answers = ["A", "B", "A"].map((first) => {
        assert.ok(db.submit("", ids.map((id, i) => sequence(id, i === 0 ? first : "C"))).success);
        const traced = binding.trace(() => read(db, (context) =>
          Array.from({ length: count }, () => total(context, "all"))));
        assert.ok(traced.dependency.complete && traced.dependency.digest !== null);
        assert.deepEqual(traced.value, Array(count).fill(count));
        if (capacity === 0) assert.equal(db.memory().retained, 0);
        return traced.dependency.digest;
      });
      assert.equal(visits, capacity === 0 ? 3 * count : count + 2);
      return answers;
    } finally {
      db.close();
    }
  }
  const kept = inspect(2 ** 20);
  assert.notEqual(kept[0], kept[1]);
  assert.equal(kept[0], kept[2]);
  assert.deepEqual(inspect(0), kept);
});

test.each([0, 1, Infinity])("a caught host identity failure invalidates nested traces and recovers at capacity %s", (capacity) => {
  let unavailable = false;
  const db = createDatabase({
    capacity,
    identity(entry) {
      if (unavailable && entry === "missing") throw new Error("identity unavailable");
      return {
        compilerDigest: "compiler", productionDigest: entry, runtime: "node", platform: "test", architecture: "test",
      };
    },
  });
  try {
    const names = labels(db);
    names.submit("A");
    const live = db.bind("", []);
    const clean = live.trace(() => names.get());
    assert.ok(clean.dependency.complete);
    for (const first of [false, true]) {
      const failed = live.trace(() => live.trace(() => {
        if (!first) assert.equal(names.get(), "A");
        unavailable = true;
        try {
          assert.throws(() => db.snapshot("missing"), /identity unavailable/);
        } finally {
          unavailable = false;
        }
        return names.get();
      }));
      assert.equal(failed.value.value, "A");
      assert.deepEqual(failed.value.dependency, { complete: false, digest: null });
      assert.deepEqual(failed.dependency, failed.value.dependency);
      assert.deepEqual(live.trace(() => names.get()), clean);
    }
  } finally {
    db.close();
  }
});
