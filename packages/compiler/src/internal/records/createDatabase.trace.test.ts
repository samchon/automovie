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
    const base = measureEdges(parentRecord.edges, parentRecord.scope, 1);
    const bytes = observed ? 2 * ("sha256:".length + 64) : 0;
    assert.equal(parentRecord.owners.edges.get(parentRecord), base + bytes);
    releaseRecord(db.store, loan);
    assert.equal(parentRecord.owners.edges.get(parentRecord), base + bytes - 8);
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
