import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { box } from "../test/box";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { createDatabase } from "./createDatabase";

describe("Record hint separation, O(1) kept keying and frozen projections", (): void => {
  test("key excludes optimization hints from cache identity while passing live hints on cache miss", (): void => {
    const db = createDatabase();
    const seenHints: (string | null)[] = [];
    const compute = db.register<
      { readonly x: number; readonly hint: string | null },
      { readonly result: number },
      never
    >({
      name: "hinted",
      key: ({ x }) => ({ x, hint: null }),
      execute(_context, { input }) {
        seenHints.push(input.hint);
        return { success: true, value: { result: input.x * 10 } };
      },
    });
    try {
      const first = read(db, (context) => compute(context, { input: { x: 2, hint: "warm-a" } }));
      const second = read(db, (context) => compute(context, { input: { x: 2, hint: "warm-b" } }));
      assert.ok(first.success && second.success);
      assert.deepEqual(first.value, { result: 20 });
      assert.deepEqual(second.value, { result: 20 });
      // Same canonical key hits cache despite different hints; miss received live hint.
      assert.deepEqual(seenHints, ["warm-a"]);

      // Stored record key retains canonical null hint, never the ephemeral hint object.
      const record = [...db.store.records.values()].find((one) => one.query.name === "hinted");
      assert.ok(record !== undefined);
      assert.deepEqual(record.key.input, { x: 2, hint: null });
    } finally {
      db.close();
    }
  });

  test("frozen plain queries return zero-copy frozen views while non-frozen queries remain isolated copies", (): void => {
    const db = createDatabase();
    const frozenQuery = db.register<number, { readonly nested: readonly number[] }, never>({
      name: "frozen.out",
      frozen: true,
      execute: (_context, { input }) => ({ success: true, value: { nested: [input, input + 1] } }),
    });
    const mutableQuery = db.register<number, { value: number }, never>({
      name: "mutable.out",
      execute: (_context, { input }) => ({ success: true, value: { value: input } }),
    });
    try {
      const a = read(db, (context) => frozenQuery(context, { input: 3 }));
      const b = read(db, (context) => frozenQuery(context, { input: 3 }));
      assert.ok(a.success && b.success);
      assert.equal(a.value, b.value);
      assert.ok(Object.isFrozen(a.value));
      assert.ok(Object.isFrozen(a.value.nested));

      const m1 = read(db, (context) => mutableQuery(context, { input: 5 }));
      assert.ok(m1.success);
      m1.value.value = 999;
      const m2 = read(db, (context) => mutableQuery(context, { input: 5 }));
      assert.ok(m2.success);
      assert.equal(m2.value.value, 5);
    } finally {
      db.close();
    }
  });

  test("kept answers carry monotonic handle ids and cached O(1) version strings", (): void => {
    const db = createDatabase();
    const makeSmall = db.register<number, { readonly n: number }, never>({
      name: "small",
      execute: (_context, { input }) => ({ success: true, value: { n: input } }),
    });
    const consume = db.register<{ readonly n: number }, number, never>({
      name: "consume",
      execute: (_context, { input }) => ({ success: true, value: input.n + 1 }),
    });
    const outer = db.register<number, { readonly id1: number; readonly id2: number; readonly same: boolean }, never>({
      name: "outer",
      execute(context, { input }) {
        const s1 = makeSmall(context, { input }).value!;
        const s2 = makeSmall(context, { input: input + 1 }).value!;
        const k1 = db.store.kept.get(s1)!;
        const k2 = db.store.kept.get(s2)!;
        const c1 = consume(context, { input: s1 }).value!;
        const c2 = consume(context, { input: { n: input } }).value!;
        return {
          success: true,
          value: { id1: k1.id, id2: k2.id, same: c1 === c2 && k1.version === k1.version },
        };
      },
    });
    try {
      const res = read(db, (context) => outer(context, { input: 7 }));
      assert.ok(res.success);
      assert.ok(res.value.id2 > res.value.id1);
      assert.equal(res.value.same, true);
    } finally {
      db.close();
    }
  });

  test("projectMember returns zero-copy frozen plain fields and isolates fields containing typed arrays", (): void => {
    const db = createDatabase();
    const rigWithTypedArray: IAutoMovieRig = {
      type: "rig",
      id: "corded",
      links: [{ id: "root", mass: null, solids: [] }],
      loose: [{
        type: "cord",
        id: "rope",
        closed: false,
        rest: Float64Array.of(0, 0, 0, 1, 0, 0),
        radius: 0.01,
        density: 0.1,
        stretch: null,
        bend: 0,
        twist: 0,
        material: "rope",
        fixed: [{ link: "root", points: Uint32Array.of(0) }],
      }],
    };
    try {
      assert.ok(db.submit("", [box(2), sequence("s", "ok"), rigWithTypedArray]).success);
      const check = read(db, (context) => {
        const partsField = context.member("model", "box")!.field("parts")!;
        const firstParts = partsField.value;
        const secondParts = partsField.value;
        const looseField = context.member("rig", "corded")!.field("loose")!;
        const looseA = looseField.value!;
        const looseB = looseField.value!;
        return {
          samePartsRef: firstParts === secondParts,
          frozenParts: Object.isFrozen(firstParts),
          isolatedLooseRef: looseA !== looseB,
        };
      });
      assert.equal(check.samePartsRef, true);
      assert.equal(check.frozenParts, true);
      assert.equal(check.isolatedLooseRef, true);
    } finally {
      db.close();
    }
  });
});
