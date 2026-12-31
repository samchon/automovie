import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { createDatabase } from "./createDatabase";
import { releaseRecord } from "./releaseRecord";

test.each([8, 16])("retains the invariant loans of %i reads across revalidation, reorder and release", (size) => {
  const trial = AutoMovieCompiler.createJobTrial();
  const db = createDatabase({ trial: () => trial });
  try {
    let builds = 0;
    let runs = 0;
    const child = db.register<number, number, never>({
      name: "test.invariant",
      execute(_context, { input }) {
        ++builds;
        return { success: true, value: input };
      },
    });
    const parent = db.register<null, number[], never>({
      name: "test.borrow",
      execute(context) {
        ++runs;
        const mode = context.member("sequence", "order")?.field("name")?.value;
        const result: number[] = [];
        for (let i = 0; i < size; ++i) {
          const input = mode === "reverse" ? size - 1 - i : mode === "same" ? 0 : i;
          const entry = child(context, { input });
          assert.ok(entry.success);
          result.push(entry.value);
        }
        return { success: true, value: result };
      },
    });
    const ask = (mode: string, expected: number[]) => {
      assert.ok(db.submit("", [sequence("order", mode)]).success);
      const answer = read(db, (context) => parent(context, { input: null }));
      assert.ok(answer.success);
      assert.deepEqual(answer.value, expected);
      const record = [...db.store.records.values()].find((item) => item.query.name === "test.borrow")!;
      assert.ok(record.edges.every((edge) => edge.type !== "record"));
      assert.deepEqual(record.lent.map((item) => item.key.input), [...new Set(expected)]);
      for (const [i, item] of record.lent.entries()) assert.equal(item.lenders?.get(record), i);
      return record;
    };
    const forward = Array.from({ length: size }, (_, i) => i);
    const original = ask("first", forward);
    const slots = original.lent;
    const children = [...slots];
    const links = children.map((item) => item.lenders);
    assert.equal(ask("again", forward).lent, slots);
    assert.equal(runs, 2);
    assert.equal(ask("reverse", [...forward].reverse()).lent, slots);
    for (const [i, item] of children.entries()) assert.equal(item.lenders, links[i]);
    const repeated = ask("same", Array<number>(size).fill(0));
    assert.equal(repeated.lent.length, 1);
    for (const item of children.slice(1)) assert.equal(item.lenders, undefined);
    assert.equal(builds, size);
    assert.equal(runs, 4);
    read(db, () => {
      const before = trial.usage().spent.dependencies;
      releaseRecord(db.store, children[0]!);
      // One queue removal and one reverse link to the surviving parent.
      assert.equal(trial.usage().spent.dependencies - before, 2);
    });
    assert.equal(repeated.lent.length, 0);
    assert.equal(children[0]!.lenders, undefined);
    const restored = ask("restored", forward);
    assert.equal(builds, size + 1);
    read(db, () => {
      const count = 1 + restored.edges.length + size;
      const before = trial.usage().spent.dependencies;
      releaseRecord(db.store, restored);
      assert.equal(trial.usage().spent.dependencies - before, count);
      for (const child of db.store.records.values()) assert.equal(child.lenders, undefined);
    });
  } finally {
    db.close();
  }
  assert.equal(db.store.bytes, 0);
});
