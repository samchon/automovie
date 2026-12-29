import assert from "node:assert/strict";
import { test } from "vitest";

import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IDatabase } from "./IDatabase";
import { createDatabase } from "./createDatabase";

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
