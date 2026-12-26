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
