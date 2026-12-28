import type { IAutoMovieSequence } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { DECLARATION_KINDS } from "../../session/DECLARATION_KINDS";
import { read } from "../../test/read";
import { comparePairs } from "../comparePairs";
import { createDatabase } from "../createDatabase";
import { emptyForest } from "./emptyForest";
import { isArrayBuffer } from "./isArrayBuffer";
import { isMap } from "./isMap";
import { isSet } from "./isSet";
import { matchesRoot } from "./matchesRoot";
import { reviseFields } from "./reviseFields";
import { samePlainValue } from "./samePlainValue";
import { stage } from "./stage";

const declare = (fields: object): IAutoMovieSequence => ({
  type: "sequence", id: "s", name: "s", rate: { numerator: 24, denominator: 1 }, entries: [], ...fields,
});

/** Count how often a value is asked for a brand that it does not have, which throws. */
function countRefusals(work: () => void): number {
  let count: number = 0;
  const getters = ([[ArrayBuffer, "byteLength"], [Map, "size"], [Set, "size"]] as const).map(([{ prototype }, name]) =>
    Object.getOwnPropertyDescriptor(prototype, name)!.get!);
  for (const getter of getters)
    Object.defineProperty(getter, "call", {
      configurable: true,
      value: (value: unknown): unknown => {
        try {
          return Reflect.apply(getter, value, []);
        } catch (error) {
          ++count;
          throw error;
        }
      },
    });
  try {
    work();
  } finally {
    for (const getter of getters) Reflect.deleteProperty(getter, "call");
  }
  return count;
}

test("a list or a record with fields is never asked whether it is a map, a set or a buffer", (): void => {
  const plain = () => declare({ rows: Array.from({ length: 20 }, (_, id) => ({ id, at: [id, { x: id }] })) });
  assert.equal(countRefusals(() => {
    const staged = stage(emptyForest(DECLARATION_KINDS, 1), [plain()], 2);
    assert.ok(staged.success);
    const root = [...staged.value.roots.values()][0]!;
    assert.equal(matchesRoot(root, plain()), true);
    assert.equal(samePlainValue(root.node.data, structuredClone(root.node.data)), true);
  }), 0);

  // Another kind of object is asked, so the count does see it.
  assert.ok(countRefusals(() => {
    assert.equal(stage(emptyForest(DECLARATION_KINDS, 1), [declare({ when: new Date(0) })], 2).success, false);
  }) > 0);
});

test("the records and lists of an opaque answer are not asked whether they are a buffer", (): void => {
  const db = createDatabase();
  const ask = db.register<string, object, never>({
    name: "test.opaqueShapes", opaque: true,
    execute: (_context, { input }) => ({
      success: true,
      value: Array.from({ length: 20 }, (_, id) => ({ id, at: [id, { x: id }], ...(input === "dated" && { on: new Date(0) }) })),
    }),
  });
  assert.equal(countRefusals(() => { read(db, (context) => ask(context, { input: "plain" })); }), 0);
  // Each date is another kind of object, so it is asked.
  assert.equal(countRefusals(() => { read(db, (context) => ask(context, { input: "dated" })); }), 20);
  db.close();
});

test("injected host brand tests and canonical field revision incur zero intrinsic getter refusals", (): void => {
  const plain = () => declare({ rows: Array.from({ length: 20 }, (_, id) => ({ id, at: [id, { x: id }] })) });
  assert.equal(countRefusals(() => {
    const staged = stage(emptyForest(DECLARATION_KINDS, 1, types), [plain()], 2);
    assert.ok(staged.success);
    const root = [...staged.value.roots.values()][0]!;
    assert.equal(matchesRoot(root, plain(), types), true);
    assert.equal(samePlainValue(root.node.data, structuredClone(root.node.data)), true);
  }), 0);
  assert.ok(countRefusals(() => {
    assert.equal(stage(emptyForest(DECLARATION_KINDS, 1, types), [declare({ when: new Date(0) })], 2).success, false);
  }) > 0);

  const db = createDatabase({ brands: types });
  const ask = db.register<string, object, never>({
    name: "test.opaqueShapesHost", opaque: true,
    execute: (_context, { input }) => ({
      success: true,
      value: Array.from({ length: 20 }, (_, id) => ({ id, at: [id, { x: id }], ...(input === "dated" && { on: new Date(0) }) })),
    }),
  });
  assert.equal(countRefusals(() => { read(db, (context) => ask(context, { input: "plain" })); }), 0);
  assert.equal(countRefusals(() => { read(db, (context) => ask(context, { input: "dated" })); }), 20);
  db.close();

  const staged = stage(emptyForest(DECLARATION_KINDS, 1, types), [plain()], 2);
  assert.ok(staged.success);
  const root = [...staged.value.roots.values()][0]!;
  assert.equal(countRefusals(() => {
    const revised = reviseFields(root.node, structuredClone(root.node.data), comparePairs());
    assert.equal(revised.get("rows"), root.node.fields.get("rows"));
  }), 0);
});

test.each([8, 16])("the default reader classifies each of %i disguised maps once per input pass", (count) => {
  const rows = Array.from({ length: count }, (_, i) =>
    Object.setPrototypeOf(Object.assign(new Map([["n", i]]), { x: 2 }), Object.prototype),
  );
  const masked = new Set<unknown>(rows);
  let reads = 0;
  const getter = Object.getOwnPropertyDescriptor(Map.prototype, "size")!.get!;
  Object.defineProperty(getter, "call", {
    configurable: true,
    value: (value: unknown): number => {
      if (masked.has(value)) ++reads;
      return Reflect.apply(getter, value, []) as number;
    },
  });
  try {
    const staged = stage(emptyForest(DECLARATION_KINDS, 1), [declare({ rows })], 2);
    assert.ok(staged.success);
    const built = reads;
    assert.ok(matchesRoot([...staged.value.roots.values()][0]!, declare({ rows })));
    assert.deepEqual([built, reads - built], [count, count]);
  } finally {
    Reflect.deleteProperty(getter, "call");
  }
});

test("a record that is compared is asked for its kind once, however many kinds there are", (): void => {
  let asked: number = 0;
  /** A record that counts how often somebody reads what kind of object it is. */
  const watch = (record: object): object => new Proxy(record, {
    getPrototypeOf: (target) => {
      ++asked;
      return Object.getPrototypeOf(target) as object | null;
    },
  });
  const rows = (each: (row: object) => object) => Array.from({ length: 20 }, (_, id) => each({ id }));
  assert.equal(samePlainValue(rows(watch), rows((row) => row)), true);
  assert.equal(asked, 20);

  // The root also asks whether it is a record at all, since a class has no place in a declaration.
  const staged = stage(emptyForest(DECLARATION_KINDS, 1), [declare({ rows: rows((row) => row) })], 2);
  assert.ok(staged.success);
  asked = 0;
  assert.equal(matchesRoot([...staged.value.roots.values()][0]!, declare({ rows: rows(watch) })), true);
  assert.equal(asked, 2 * 20);
});

test("a buffer, a map and a set are known also under the prototype of a record", (): void => {
  const known = [new ArrayBuffer(2), new Map([["a", 1]]), new Set([1])].flatMap((value): object[] => [
    value, Object.setPrototypeOf(structuredClone(value), Object.prototype), Object.setPrototypeOf(structuredClone(value), null),
  ]);
  assert.deepEqual(known.map((one) => [isArrayBuffer(one), isMap(one), isSet(one)].indexOf(true)), [0, 0, 0, 1, 1, 1, 2, 2, 2]);

  // Where a record without a field stood, a set in its guise is refused and not taken for the same.
  const staged = stage(emptyForest(DECLARATION_KINDS, 1), [declare({ data: {} })], 2);
  assert.ok(staged.success);
  for (const guise of known.slice(7))
    assert.equal(stage(staged.value, [declare({ data: guise })], 3).success, false);
});


test("a shared buffer cannot stand in for a record even with matching own fields", () => {
  for (const brands of [undefined, types]) {
    const start = stage(emptyForest(DECLARATION_KINDS, 1, brands), [declare({ data: { x: 2 } })], 2);
    assert.ok(start.success);
    const root = [...start.value.roots.values()][0]!;
    for (const prototype of [SharedArrayBuffer.prototype, null, Object.prototype]) {
      const shared = new SharedArrayBuffer(8);
      const data = Object.setPrototypeOf(Object.assign(shared, { x: 2 }), prototype);
      const incoming = declare({ data });
      assert.equal(matchesRoot(root, incoming, brands), false);
      const refused = stage(start.value, [incoming], 3);
      assert.ok(!refused.success);
      assert.deepEqual(refused.errors.map(({ kind, segments }) => [kind, segments]), [["unsupported", [0, "data"]]]);
      assert.equal(refused.value, start.value);
      const bytes = new Uint8Array(shared);
      bytes[0] = 7;
      const accepted = stage(start.value, [declare({ data: bytes })], 4);
      assert.ok(accepted.success);
      bytes[0] = 3;
      const saved = [...accepted.value.roots.values()][0]!.node.data.data;
      assert.ok(saved instanceof Uint8Array);
      assert.equal(saved[0], 7);
    }
  }
});

test("own fields do not disguise a collection as declaration data", () => {
  const staged = stage(emptyForest(DECLARATION_KINDS, 1), [declare({ data: { x: 2 } })], 2);
  assert.ok(staged.success);
  for (const proto of [null, Object.prototype]) {
    const disguise = (value: object): object => Object.setPrototypeOf(Object.assign(value, { x: 2 }), proto);
    const set = disguise(new Set([1]));
    const map = disguise(new Map([["a", 1]]));
    const buffer = disguise(new ArrayBuffer(2));
    assert.ok(isSet(set) && isMap(map) && isArrayBuffer(buffer));
    for (const data of [set, map, buffer]) assert.equal(matchesRoot([...staged.value.roots.values()][0]!, declare({ data })), false);
    assert.equal(stage(staged.value, [declare({ data: set })], 3).success, false);
    for (const [data, expected] of [[map, new Map([["a", 1]])], [buffer, new ArrayBuffer(2)]] as const) {
      const changed = stage(staged.value, [declare({ data })], 3);
      assert.ok(changed.success);
      assert.ok(matchesRoot([...changed.value.roots.values()][0]!, declare({ data: expected })));
    }
  }
});
