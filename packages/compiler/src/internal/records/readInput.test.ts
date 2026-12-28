import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { read } from "../test/read";
import { createDatabase } from "./createDatabase";

interface IPrepared {
  readonly shared: { readonly data: Float64Array };
  readonly own: Float64Array;
}

test("a kept answer is encoded once for all inputs that hold it, and a copy of it each time", (): void => {
  const db = createDatabase();
  try {
    const prepare = db.register<null, Float64Array, never>({
      name: "prepare", execute: () => ({ success: true, value: Float64Array.from({ length: 200 }, (_, i) => i) }),
    });
    const consume = db.register<{ readonly data: Float64Array; readonly step: number }, number, never>({
      name: "consume", execute: (_context, { input }) => ({ success: true, value: input.data[0]! + input.step }),
    });
    // Only a query sees kept answers. A request is given a copy.
    const check = db.register<null, readonly (number | null)[], never>({
      name: "check",
      execute(context) {
        const { value: kept } = prepare(context, { input: null });
        assert.ok(kept !== null);
        const copy = kept.slice();
        const ask = (): readonly (number | null)[] => [kept, copy].map((data) => consume(context, { input: { data, step: 1 } }).value);
        assert.deepEqual(ask(), [1, 1]);
        // Nobody writes to a kept answer. A write shows here who reads the bytes again.
        for (const data of [kept, copy]) data[0] = 10;
        return { success: true, value: ask() };
      },
    });
    assert.deepEqual(read(db, (context) => check(context, { input: null })).value, [1, 11]);
  } finally {
    db.close();
  }
});

/**
 * A small answer is written in full in each input, down to the buffer in its innermost part. Whoever
 * encodes a part asks first whether it is known, so the questions count the parts that are encoded.
 */
test("a small answer is encoded once down to its last level, for all inputs that hold it", (): void => {
  interface INest { readonly inner?: INest; readonly data?: Float64Array }
  const DEPTH: number = 8;
  const db = createDatabase();
  const { kept, partDigests } = db.store;
  const get = kept.get;
  try {
    const prepare = db.register<number, INest, never>({
      name: "prepare",
      execute: (_context, { input }) => ({
        success: true,
        value: Array.from({ length: DEPTH }).reduce<INest>((inner) => ({ inner }), { data: new Float64Array(200).fill(input) }),
      }),
    });
    const consume = db.register<{ readonly nest: INest; readonly step: number }, number, never>({
      name: "consume", execute: (_context, { input }) => ({ success: true, value: input.step }),
    });
    const check = db.register<null, null, never>({
      name: "check",
      execute(context) {
        const nest: INest = prepare(context, { input: 1 }).value!;
        const levels: INest[] = [nest];
        while (levels.at(-1)!.inner !== undefined) levels.push(levels.at(-1)!.inner!);
        const { data } = levels.at(-1)!;
        const asked: Map<object, number> = new Map();
        kept.get = function (item) {
          asked.set(item, (asked.get(item) ?? 0) + 1);
          return get.call(this, item);
        };
        const ask = (value: INest, step: number): number[] => {
          asked.clear();
          assert.equal(consume(context, { input: { nest: value, step } }).value, step);
          return [...levels.slice(1), data!].map((item) => asked.get(item) ?? 0);
        };
        const once: number[] = ask(nest, 1);
        assert.equal(once.length, DEPTH + 1);
        assert.deepEqual(once, once.map(() => 1));
        assert.deepEqual(ask(nest, 2), once.map(() => 0));
        // A part of it is known by its bytes too. Only the copy that the record keeps goes through it.
        assert.deepEqual(ask(levels[1]!, 3), [2, ...once.slice(1).map(() => 1)]);
        assert.equal(partDigests.size, DEPTH + 1);

        // An equal answer that nobody knows gives the same name, and another number gives another.
        const names = [1, 1, 2].map((fill, i) => {
          const own: INest = levels.slice(1).reduce<INest>((inner) => ({ inner }), { data: new Float64Array(200).fill(fill) });
          consume(context, { input: { nest: i === 0 ? nest : own, step: 4 } });
          return [...db.store.records.values()].filter(({ query }) => query.name === "consume").at(-1)!.version;
        });
        assert.equal(names[0], names[1]);
        assert.notEqual(names[1], names[2]);
        return { success: true, value: null };
      },
    });
    assert.ok(read(db, (context) => check(context, { input: null })).success);
  } finally {
    kept.get = get;
    db.close();
  }
  assert.equal(partDigests.size, 0);
});

for (const capacity of [Infinity, 0])
  test(`retained inputs share nested digests until release at capacity ${capacity}`, (): void => {
    const db = createDatabase({ capacity });
    try {
      const leaf = (seed: number): Float64Array =>
        Float64Array.from({ length: 200 }, (_, i) => seed + i * 0.5);
      const prepare = db.register<number, IPrepared, never>({
        name: "prepare",
        execute: (_context, { input }) => ({
          success: true,
          value: { shared: { data: leaf(input) }, own: leaf(input + 1000) },
        }),
      });
      const share = db.register<IPrepared, IPrepared, never>({
        name: "share",
        execute: (_context, { input }) => ({
          success: true,
          value: { shared: input.shared, own: leaf(2000) },
        }),
      });
      const consume = db.register<{ readonly prepared: IPrepared; readonly step: number }, number, never>({
        name: "consume",
        execute: (_context, { input }) => ({
          success: true,
          value: input.prepared.shared.data[0]! + input.step,
        }),
      });

      // Only a query sees retained answers. The request boundary copies mutable arrays.
      const check = db.register<number, number, never>({
        name: "check",
        execute: (context, { input }) => {
          const first = prepare(context, { input });
          assert.ok(first.success);
          const a = first.value;
          const kept = db.store.kept.get(a);
          assert.ok(kept);
          assert.equal(kept.digest, null);
          assert.equal(kept.parts, undefined);
          assert.equal(db.store.partDigests.size, 0);

          const key = { prepared: a, step: 1 };
          const r1 = consume(context, { input: key });
          const r2 = consume(context, { input: { prepared: a, step: 2 } });
          assert.ok(r1.success && r1.value === 2);
          assert.ok(r2.success && r2.value === 3);
          assert.deepEqual(Object.getOwnPropertySymbols(db.store.kept), []);
          assert.equal(db.store.partDigests.size, 3);
          assert.equal(db.store.partDigests.get(a.shared)?.references, 1);
          assert.equal(db.store.partDigests.get(a.shared.data)?.references, 1);
          assert.equal(db.store.partDigests.get(a.own)?.references, 1);

          // An empty lookup still uses the canonical compact encoding for nested parts.
          const record = [...db.store.records.values()].find((r) => r.query.name === "consume");
          const { bytes } = Plain.encodePlainContent(key, undefined, new Map());
          assert.equal(record?.version, `content:${AutoMovieGeometryPicture.digestAutoMovieBytes(bytes)}`);

          const second = share(context, { input: a });
          assert.ok(second.success);
          const b = second.value;
          assert.equal(b.shared, a.shared);
          const r3 = consume(context, { input: { prepared: b, step: 3 } });
          assert.ok(r3.success && r3.value === 4);
          assert.equal(db.store.partDigests.size, 4);
          assert.equal(db.store.partDigests.get(a.shared)?.references, 2);
          assert.equal(db.store.partDigests.get(a.shared.data)?.references, 2);
          assert.equal(db.store.partDigests.get(b.own)?.references, 1);
          return r3;
        },
      });
      const answer = read(db, (context) => check(context, { input: 1 }));
      assert.ok(answer.success && answer.value === 4);
      if (capacity === 0) {
        assert.equal(db.store.bytes, 0);
        assert.equal(db.store.charges.size, 0);
        assert.equal(db.store.kept.size, 0);
        assert.equal(db.store.partDigests.size, 0);
      } else {
        assert.equal(db.store.kept.size, 2);
        assert.equal(db.store.partDigests.size, 4);
      }
    } finally {
      db.close();
    }
    assert.equal(db.store.kept.size, 0);
    assert.equal(db.store.partDigests.size, 0);
  });
