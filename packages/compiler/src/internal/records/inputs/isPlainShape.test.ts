import type { IAutoMoviePartScene, IAutoMovieSequence } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { DECLARATION_KINDS } from "../../session/DECLARATION_KINDS";
import { read } from "../../test/read";
import { cubeModel } from "../../test/saloonRooms";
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
function countRefusals(work: () => void, shared?: { refusals: number }): number {
  let count: number = 0;
  const getters = ([[ArrayBuffer, "byteLength"], [Map, "size"], [Set, "size"]] as const).map(([{ prototype }, name]) =>
    Object.getOwnPropertyDescriptor(prototype, name)!.get!);
  const sharedLength = Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, "byteLength")!.get!;
  if (shared) getters.push(sharedLength);
  for (const getter of getters)
    Object.defineProperty(getter, "call", {
      configurable: true,
      value: (value: unknown): unknown => {
        try {
          return Reflect.apply(getter, value, []);
        } catch (error) {
          if (shared && getter === sharedLength) ++shared.refusals;
          else ++count;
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

test.each([8, 16])("Preserve reader isolation and edited space ownership through rejected inputs at %i reads", (count) => {
  const events: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ name, type }) { if (type === "execute") events.push(name); },
  });
  using cold = new AutoMovieCompiler({ capacity: 0 });
  const model = cubeModel("box", 0.1);
  const other = cubeModel("other", 0.2);
  const frame = { xyz: [3, 0, 0], xyzw: [0, 0, 0, 1] } as const;
  const scene: IAutoMoviePartScene = {
    space: {
      type: "space", id: "space", places: [{ name: "a/b", frame, use: model.root }],
    },
    bodies: [{
      id: "moving", rig: { type: "reference", target: "part-model", id: "box" }, fixed: true,
      replaces: { path: ["a/b"], iterations: [] },
    }],
    seconds: 1, statements: [], bindings: [], attachments: [], body: "moving",
    request: { ports: ["side"], controls: [] },
  };
  for (const target of [compiler, cold]) assert.ok(target.replace([model, other]).success);
  const saved = compiler.parts.scene(scene);
  assert.ok(saved.success);
  try {
    const original = saved.value.sample(0);
    assert.ok(original.success);
    const rejected = Object.setPrototypeOf(Object.assign(new Map(), cubeModel("box", 4)), Object.prototype);
    const changed = compiler.update(rejected);
    assert.ok(!changed.success);
    assert.deepEqual(changed, cold.update(rejected));
    assert.deepEqual(changed.errors.map(({ kind }) => kind), ["unsupported"]);
    assert.ok(compiler.update(cubeModel("other", 0.8)).success);
    assert.ok(cold.update(cubeModel("other", 0.8)).success);
    events.length = 0;
    const active = compiler.parts.scene(scene);
    const reference = cold.parts.scene(scene);
    assert.ok(!active.success && !reference.success);
    assert.equal(active.value, null);
    assert.equal(reference.value, null);
    assert.ok(active.motion !== undefined && reference.motion !== undefined);
    assert.deepEqual(active.errors, reference.errors);
    assert.ok(active.errors.length >= 1 && active.errors.every(({ kind }) => kind === "unsupported"));
    const appearance = compiler.parts.appearance("box");
    assert.ok(!appearance.success && appearance.value !== null);
    assert.deepEqual(appearance.errors.map(({ kind, path }) => [kind, path]), [["unsupported", "$.update[0]"]]);
    assert.deepEqual(active.motion, reference.motion);
    for (let i = 0; i < count; ++i) {
      const at = i / count;
      assert.deepEqual(saved.value.sample(at), original);
    }
    assert.deepEqual(events.filter((name) => name === "partModel.space" || name === "partModel.assembleUse" ||
      name === "partModel.compile" || name === "stagingCompilation.played"), []);
    // Clean repair with identical accepted bytes clears the rejection without rerunning geometry/kinematics.
    assert.ok(compiler.update(model).success);
    assert.ok(cold.update(model).success);
    events.length = 0;
    const repaired = compiler.parts.scene(scene);
    const coldRepaired = cold.parts.scene(scene);
    assert.ok(repaired.success && coldRepaired.success);
    try {
      for (let i = 0; i < count; ++i) {
        const at = i / count;
        assert.deepEqual(saved.value.sample(at), original);
        assert.deepEqual(repaired.value.sample(at), coldRepaired.value.sample(at));
        assert.deepEqual(repaired.value.world("moving", at), saved.value.world("moving", at));
      }
      assert.deepEqual(events.filter((name) => name === "partModel.space" || name === "partModel.assembleUse" ||
        name === "partModel.compile" || name === "stagingCompilation.played"), []);
    } finally {
      repaired.value.close();
      coldRepaired.value.close();
    }
  } finally {
    saved.value.close();
  }
});

test.each([20, 40])("unhosted admission probes each of %i anonymous row trees once per pass and zero times for canonical snapshots or repeated leaves (#7886)", (count): void => {
  const plain = () => declare({ rows: Array.from({ length: count }, (_, id) => ({ id, at: [id, { x: id }] })) });
  // Without host brands, ECMA-262 cannot separate `{ x: id }` from a prototype-replaced
  // collection without intrinsic slot probes; each distinct raw record is probed exactly
  // once per pass (shared across admitRoot + snapshotRoot) and zero times on arrays,
  // repeated object references in one pass, or canonical snapshot comparison.
  const distinctRecords: number = 2 * count + 2; // root, rate, and 2 records per row
  const shared = { refusals: 0 };
  let root!: ReturnType<typeof stage>["value"]["roots"] extends ReadonlyMap<string, infer R> ? R : never;
  const ordinary = countRefusals(() => {
    const staged = stage(emptyForest(DECLARATION_KINDS, 1), [plain()], 2);
    assert.ok(staged.success);
    root = [...staged.value.roots.values()][0]!;
    assert.equal(matchesRoot(root, plain()), true);
  }, shared);
  assert.equal(ordinary, 3 * 2 * distinctRecords, JSON.stringify({ ordinary, shared }));
  assert.equal(shared.refusals, 2 * distinctRecords);

  // Repeated references to the same raw record within one pass incur only one probe.
  const reusedLeaf = { x: 7 };
  const sharedReused = { refusals: 0 };
  const repeatedOrdinary = countRefusals(() => {
    const staged = stage(
      emptyForest(DECLARATION_KINDS, 1),
      [declare({ rows: Array.from({ length: count }, () => reusedLeaf) })],
      2,
    );
    assert.ok(staged.success);
  }, sharedReused);
  // Only 3 distinct records: root, rate, and reusedLeaf (arrays incur 0 probes).
  assert.equal(repeatedOrdinary, 3 * 3);
  assert.equal(sharedReused.refusals, 3);

  // Canonical snapshot comparison incurs zero refusals even without host brands.
  const canonicalShared = { refusals: 0 };
  const canonicalOrdinary = countRefusals(() => {
    assert.equal(samePlainValue(root.node.data, structuredClone(root.node.data)), true);
  }, canonicalShared);
  assert.deepEqual([canonicalOrdinary, canonicalShared.refusals], [0, 0]);

  // Positive control: a Date is refused and observed by the refusal counter.
  assert.ok(countRefusals(() => {
    assert.equal(stage(emptyForest(DECLARATION_KINDS, 1), [declare({ when: new Date(0) })], 2).success, false);
  }) > 0);
});

test.each([20, 40])("unhosted opaque inspection probes each of %i anonymous row records once and observes every Date (#7886)", (count): void => {
  const db = createDatabase();
  const ask = db.register<string, object, never>({
    name: "test.opaqueShapes", opaque: true,
    execute: (_context, { input }) => ({
      success: true,
      value: Array.from({ length: count }, (_, id) => ({
        id,
        at: [id, { x: id }],
        ...(input === "dated" && { on: new Date(0) }),
      })),
    }),
  });
  try {
    // Unhosted anonymous literals: 1 probe per distinct raw record (envelope + 2 records/row); arrays incur 0.
    const distinctRecords: number = 2 * count + 1;
    const shared = { refusals: 0 };
    const ordinary = countRefusals(() => { read(db, (context) => ask(context, { input: "plain" })); }, shared);
    const dated = countRefusals(() => { read(db, (context) => ask(context, { input: "dated" })); });
    assert.equal(ordinary, 3 * distinctRecords, JSON.stringify({ ordinary, shared, dated }));
    assert.equal(shared.refusals, distinctRecords);
    assert.equal(dated, ordinary + 3 * count);
  } finally {
    db.close();
  }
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
  // Host brand checks establish non-buffer status for both plain records and Date instances without throwing.
  assert.equal(countRefusals(() => { read(db, (context) => ask(context, { input: "plain" })); }), 0);
  assert.equal(countRefusals(() => { read(db, (context) => ask(context, { input: "dated" })); }), 0);
  db.close();
  // Positive control: without host brands, Date non-records incur real intrinsic buffer refusals.
  const unhosted = createDatabase();
  const askUnhosted = unhosted.register<string, object, never>({
    name: "test.opaqueShapesUnhostedControl", opaque: true,
    execute: () => ({ success: true, value: Array.from({ length: 20 }, (_, id) => new Date(id)) }),
  });
  assert.equal(countRefusals(() => { read(unhosted, (context) => askUnhosted(context, { input: "dated" })); }), 3 * 21);
  unhosted.close();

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

test.each([8, 16])("checks a masked map in %i places once per edit and reads its current entries", (count) => {
  const bytes = Uint8Array.of(1);
  const map = new Map([["key", bytes]]);
  Object.setPrototypeOf(map, null);
  const rows = Array.from({ length: count }, () => map);
  const input = (tail: number) => declare({ rows, tail });
  const db = createDatabase();
  const getter = Object.getOwnPropertyDescriptor(Map.prototype, "size")!.get!;
  let probes = 0;
  Object.defineProperty(getter, "call", {
    configurable: true,
    value(item: object): unknown {
      if (item === map) ++probes;
      return Reflect.apply(getter, item, []);
    },
  });
  try {
    const submit = (tail: number) => {
      const declarations = [input(tail)];
      assert.ok(db.submit("", declarations).success);
      return [...db.snapshot("")!.roots.values()][0]!;
    };
    const initial = submit(1);
    const first = probes;
    const edited = submit(2);
    const second = probes;
    assert.equal(initial.node.fields.get("rows"), edited.node.fields.get("rows"));
    assert.notEqual(initial.node.fields.get("tail"), edited.node.fields.get("tail"));
    bytes[0] = 3;
    const revised = submit(2);
    const third = probes;
    assert.notEqual(revised.node.fields.get("rows"), edited.node.fields.get("rows"));
    const bind = db.bind("", []);
    const local = bind({ local: input(3) }, (context) => {
      const root = [...db.seen(context).forest.roots.values()][0]!;
      assert.equal(root.node.fields.get("rows"), revised.node.fields.get("rows"));
      return { success: true, value: root.node.data.tail };
    });
    assert.ok(local.success);
    assert.equal(local.value, 3);
    const expected = (n: number) => Array.from({ length: count }, () => new Map([["key", Uint8Array.of(n)]]));
    assert.deepEqual(initial.node.data.rows, expected(1));
    assert.deepEqual(revised.node.data.rows, expected(3));
    assert.deepEqual([first, second - first, third - second, probes - third], [1, 1, 1, 1]);
  } finally {
    Reflect.deleteProperty(getter, "call");
    db.close();
  }
});

test.each([8, 16])("%i masked binary inputs are identified once per snapshot and match, never again for their views", (count) => {
  for (const brands of [undefined, types]) {
    const rows = Array.from({ length: count }, (_, i) => {
      const view = Uint8Array.of(i);
      const data = view.buffer;
      Object.setPrototypeOf(data, i % 2 === 0 ? null : Object.prototype);
      Object.defineProperty(data, "byteLength", { enumerable: true, value: 0 });
      return { data, view };
    });
    const input = declare({ rows });
    const raw = new Set<object>(rows.map(({ data }) => data));
    const length = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")!.get!;
    let reads = 0;
    Object.defineProperty(length, "call", {
      configurable: true,
      value(item: object): unknown {
        if (raw.has(item)) ++reads;
        return Reflect.apply(length, item, []);
      },
    });
    try {
      const base = emptyForest(DECLARATION_KINDS, 1, brands);
      const first = stage(base, [input], 2);
      assert.ok(first.success);
      const original = [...first.value.roots.values()][0]!;
      const built = reads;
      assert.ok(matchesRoot(original, input, brands));
      const matched = reads - built;
      rows[count - 1]!.view[0] = 99;
      assert.equal(matchesRoot(original, input, brands), false);
      const edited = stage(first.value, { update: [input] }, 3);
      const cold = stage(base, [input], 3);
      assert.ok(edited.success && cold.success);
      const changed = [...edited.value.roots.values()][0]!;
      assert.notEqual(changed.node.fields.get("rows"), original.node.fields.get("rows"));
      assert.deepEqual(changed.node.data, [...cold.value.roots.values()][0]!.node.data);
      assert.deepEqual([built, matched], [count, count]);
    } finally {
      Reflect.deleteProperty(length, "call");
    }
  }
});

test.each([8, 16])("an opaque answer reads the length of each of %i disguised buffers once", (count) => {
  for (const brands of [undefined, types]) {
    const db = createDatabase({ brands });
    const buffers = Array.from({ length: count }, (_, i): object => {
      const buffer = i % 2 ? new SharedArrayBuffer(i + 1) : new ArrayBuffer(i + 1);
      Object.defineProperty(buffer, "byteLength", { value: 0, enumerable: true });
      return Object.setPrototypeOf(buffer, i % 4 < 2 ? null : Object.prototype);
    });
    const ask = db.register<number, object, never>({
      name: "test.maskedBuffers", opaque: true,
      execute: () => ({ success: true, value: [buffers, buffers] }),
    });
    let reads = 0;
    const getters = [ArrayBuffer, SharedArrayBuffer].map(({ prototype }) =>
      Object.getOwnPropertyDescriptor(prototype, "byteLength")!.get!);
    for (const getter of getters)
      Object.defineProperty(getter, "call", {
        configurable: true,
        value: (item: object): unknown => {
          const size: unknown = Reflect.apply(getter, item, []);
          if (buffers.includes(item)) ++reads;
          return size;
        },
      });
    try {
      const result = read(db, (context) => ask(context, { input: 1 }));
      assert.ok(result.success);
      assert.deepEqual(buffers.map((item) => db.store.charges.get(item)?.bytes), buffers.map((_, i) => i + 1));
      assert.equal(reads, count);
    } finally {
      for (const getter of getters) Reflect.deleteProperty(getter, "call");
      db.close();
    }
  }
});

test.each([8, 16])("%i in-place edits inside a masked map revise the field and preserve the old snapshot", (count) => {
  for (const brands of [undefined, types]) {
    const start = emptyForest(DECLARATION_KINDS, 1, brands);
    const bytes = new Uint8Array(count);
    const buffer = Object.setPrototypeOf(Object.assign(bytes.buffer, { x: 2 }), null);
    const data = Object.setPrototypeOf(Object.assign(new Map([[1, buffer]]), { x: 2 }), Object.prototype);
    const input = declare({ data });
    const initial = stage(start, [input], 2);
    assert.ok(initial.success);
    const original = [...initial.value.roots.values()][0]!;
    const digest = original.content;
    let last = initial.value;
    for (let i = 0; i < count; ++i) {
      bytes[i] = i + 1;
      const before = [...last.roots.values()][0]!;
      assert.equal(matchesRoot(before, input, brands), false);
      const updated = stage(last, { update: [input] }, 3 + i);
      const cold = stage(start, [input], 3 + i);
      assert.ok(updated.success && cold.success);
      const current = [...updated.value.roots.values()][0]!;
      const fresh = [...cold.value.roots.values()][0]!;
      assert.notEqual(current.node.fields.get("data"), before.node.fields.get("data"));
      assert.equal(current.node.fields.get("rate"), before.node.fields.get("rate"));
      assert.notEqual(current.content, before.content);
      assert.equal(current.content, fresh.content);
      assert.deepEqual(current.node.data, fresh.node.data);
      assert.deepEqual(current.node.data.data, new Map([[1, bytes.slice().buffer]]));
      assert.equal(stage(updated.value, [input], 4 + i).value, updated.value);
      last = updated.value;
    }
    assert.equal(original.content, digest);
    assert.deepEqual(original.node.data.data, new Map([[1, new ArrayBuffer(count)]]));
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
      assert.equal(refused.value.roots.get(root.key), root);
      assert.deepEqual(
        refused.value.admissions.get(root.key)?.map(({ kind, segments }) => [kind, segments]),
        [["unsupported", [0, "data"]]],
      );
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
