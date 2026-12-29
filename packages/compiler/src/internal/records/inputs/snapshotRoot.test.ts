import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { DeclarationKinds } from "./DeclarationKinds";
import type { ICollection } from "./ICollection";
import type { IMember } from "./IMember";
import type { IRoot } from "./IRoot";
import { collectionKey } from "./collectionKey";
import { matchesRoot } from "./matchesRoot";
import { snapshotRoot } from "./snapshotRoot";

const KINDS: DeclarationKinds = new Map([["sequence", { rows: { rows: { type: "row" } } }]]);

/** A declaration with fields that its type does not state, as an untyped author can hand one in. */
const declare = (fields: object): IAutoMovieSequence =>
  ({
    type: "sequence",
    id: "one",
    name: "alpha",
    rate: { numerator: 24, denominator: 1 },
    entries: [],
    ...fields,
  }) as IAutoMovieSequence;

const take = (fields: object): { readonly root: IRoot; readonly errors: readonly unknown[] } => {
  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  const root: IRoot = snapshotRoot(KINDS, new Map(), declare(fields), [], errors);
  return { root, errors };
};

const dataOf = <Value>({ root }: ReturnType<typeof take>): Value => root.node.data as Value;

test("preserves keyed model groups whose names also spell source fields", () => {
  const rows = (id: string) => ({
    byKey: Object.fromEntries(["location", "__proto__", "constructor"].map((key) => [
      key,
      Object.fromEntries(["file", "line", "column"].map((piece) => [
        piece, { part: { type: "reference", target: "part-model", id: key === "location" ? id : piece } },
      ])),
    ])),
  });
  const input = rows("wide");
  const saved = take(input);
  assert.deepEqual(saved.errors, []);
  assert.deepEqual(dataOf<typeof input>(saved).byKey, input.byKey);
  assert.ok(matchesRoot(saved.root, declare(rows("wide"))));
  assert.ok(!matchesRoot(saved.root, declare(rows("narrow"))));
});

/** The same declaration, written out at each place. */
function apart(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(apart);
  if (value === null || typeof value !== "object" || ArrayBuffer.isView(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, apart(item)]));
}

test("a value inside nested declarations is compared with its earlier version once, however deep it lies", (): void => {
  /** A declaration that holds the next one, with one leaf in the innermost. */
  const nest = (depth: number, value: number): object => {
    let inner: object = { leaf: { value }, still: { value: 0 } };
    for (let level: number = depth; level > 1; --level)
      inner = { inner: declare({ id: `level${level}`, ...inner }) };
    return inner;
  };
  const snapshot = (previous: ReadonlyMap<string, ICollection>, fields: object): IRoot => {
    const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
    const root: IRoot = snapshotRoot(KINDS, previous, declare(fields), [], errors);
    assert.deepEqual(errors, []);
    return root;
  };
  for (const depth of [1, 2, 4]) {
    const first: IRoot = snapshot(new Map(), nest(depth, 1));
    // The same earlier version, whose innermost values count how often they are read.
    let reads: number = 0;
    const watched: Map<unknown, unknown> = new Map();
    const watch = (value: unknown): unknown => {
      if (value === null || typeof value !== "object") return value;
      const known: unknown = watched.get(value);
      if (known !== undefined) return known;
      const own: unknown = Array.isArray(value) ? value.map(watch) : {};
      watched.set(value, own);
      if (!Array.isArray(value))
        for (const [name, item] of Object.entries(value))
          Object.defineProperty(own, name, {
            enumerable: true,
            get: (): unknown => {
              if (name === "value") ++reads;
              return watch(item);
            },
          });
      return own;
    };
    const previous: Map<string, ICollection> = new Map();
    for (const member of [first.node, ...first.children])
      previous.set(collectionKey(member.type, member.scope), {
        members: new Map([[member.id, { ...member, data: watch(member.data) as IMember["data"] }]]),
      });
    assert.equal(previous.size, depth);
    // What cannot change any more is known to all of them together.
    for (const { immutable, data } of first.children) {
      assert.equal(immutable, first.node.immutable);
      assert.ok(immutable?.has(data));
    }

    const same: IRoot = snapshot(previous, nest(depth, 1));
    assert.equal(reads, 2, `${depth} levels`);
    for (const [i, member] of [same.node, ...same.children].entries())
      assert.deepEqual([...member.fields.values()], [...[first.node, ...first.children][i]!.fields.values()]);

    // An edit of the innermost leaf gives a new revision to what holds it, and to nothing else.
    reads = 0;
    const edited: IRoot = snapshot(previous, nest(depth, 2));
    assert.equal(reads, 2, `${depth} levels`);
    const kept = [first.node, ...first.children];
    for (const [i, member] of [edited.node, ...edited.children].entries())
      for (const [name, field] of member.fields)
        assert.equal(field === kept[i]!.fields.get(name), name !== "leaf" && name !== "inner", name);
  }
});

describe("an object that stands at several places of a declaration", (): void => {
  /** Rows that all hold one form of `size` points, which counts how often it is read. */
  function rowsOf(count: number, size: number): { fields: object; reads: () => number } {
    let reads: number = 0;
    const outline: object[] = Array.from({ length: size }, (_, i) => ({ x: i, y: -i }));
    const form: object = {
      type: "sheet",
      get outline(): object[] {
        ++reads;
        return outline;
      },
    };
    return {
      fields: { rows: Array.from({ length: count }, (_, i) => ({ id: `row${i}`, form })) },
      reads: () => reads,
    };
  }

  test("a shared list is read once while records in the same list stay distinct", () => {
    for (const depth of [4, 8, 12]) {
      let reads: number = 0;
      let data: unknown = { get x() { ++reads; return 1; } };
      for (let i = 0; i < depth; ++i) data = [data, data];
      const result = take({ data });
      assert.deepEqual(result.errors, []);
      assert.equal(reads, 2);
      let list = dataOf<{ data: unknown[] }>(result).data;
      for (let i = 1; i < depth; ++i) {
        assert.equal(list[0], list[1]);
        list = list[0] as unknown[];
      }
      assert.notEqual(list[0], list[1]);
      assert.deepEqual(list, [{ x: 1 }, { x: 1 }]);
    }
    const cycle: unknown[] = [];
    cycle.push(cycle);
    assert.equal(take({ cycle }).errors.length, 1);
  });

  test("is read and copied once, however many rows hold it", (): void => {
    for (const count of [2, 40]) {
      const { fields, reads } = rowsOf(count, 3);
      const taken = take(fields);
      assert.equal(reads(), 1, `${count} rows`);
      const { rows } = dataOf<{ rows: readonly { form: object }[] }>(taken);
      assert.equal(rows.length, count);
      assert.equal(new Set(rows.map(({ form }) => form)).size, 1);
      // Each row is told at its own place, so it keeps its own copy and scope.
      assert.equal(new Set(rows).size, count);
      assert.deepEqual(rows.map((row) => taken.root.scopes.get(row)!.at(-1)!.id), rows.map((_, i) => `row${i}`));
      const written = take(apart(fields) as object);
      assert.deepEqual(taken.root.node.data, written.root.node.data);
      assert.equal(taken.root.content, written.root.content);
    }
  });

  test("is charged once, and each further place for its reference", (): void => {
    const growth = (size: number): number =>
      take(rowsOf(3, size).fields).root.bytes - take(rowsOf(2, size).fields).root.bytes;
    assert.equal(growth(300), growth(3));
  });

  test("keeps at every place what belongs to the place", (): void => {
    const located = { location: { file: "form.ts", line: 3, column: 1 }, radius: 1 };
    const child = { type: "sequence", id: "inner", name: null };
    const faulty = { build: (): number => 1 };
    const binary = { table: Uint8Array.of(1, 2) };
    const plain = { x: 1 };
    const cases: Readonly<Record<string, object>> = {
      location: { left: located, right: located },
      child: { rows: [{ id: "a", inner: child }, { id: "b", inner: child }] },
      finding: { left: faulty, right: faulty },
      // Within a reference the same object names an owner and declares nothing.
      reference: { at: { type: "reference", id: "x", scope: { first: child } }, inner: child },
      buffer: { left: binary, right: binary },
      element: { points: [plain, plain] },
    };
    for (const [name, fields] of Object.entries(cases)) {
      const [here, there] = [take(fields), take(apart(fields) as object)];
      assert.deepEqual(here.errors, there.errors, name);
      assert.deepEqual(here.root.node.data, there.root.node.data, name);
      assert.equal(here.root.positions, there.root.positions, name);
      assert.deepEqual(
        here.root.children.map(({ id, scope }) => [id, scope]),
        there.root.children.map(({ id, scope }) => [id, scope]),
        name,
      );
    }
    const places = dataOf<{ left: object; right: object }>(take(cases.location!));
    assert.notEqual(places.left, places.right);
    assert.equal(take(cases.child!).root.children.length, 2);
    assert.equal(take(cases.finding!).errors.length, 2);
    assert.equal(take(cases.reference!).root.children.length, 1);
    // A buffer can be written to, so no two places hold the same one.
    const { left, right } = dataOf<{ left: typeof binary; right: typeof binary }>(take(cases.buffer!));
    assert.notEqual(left.table, right.table);
    // A later reader tells an element of a list by its object.
    const { points } = dataOf<{ points: readonly object[] }>(take(cases.element!));
    assert.notEqual(points[0], points[1]);
  });
});
