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

describe("repeated declarations in one scope", () => {
  const at = (line: number, fields: object = {}) => declare({
    id: "inner", location: { file: "scene.ts", line, column: 1 }, ...fields,
  });
  function inspect(fields: object) {
    const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
    const told: typeof errors = [];
    const root = snapshotRoot(KINDS, new Map(), declare(fields), [], errors, told);
    assert.deepEqual(errors, []);
    return {
      members: root.children.map(({ id, sources, data }) => [id, sources.at(-1)?.line, data.name]),
      findings: told.map(({ kind, segments, sources }) => [kind, segments, sources.map(({ line }) => line)]),
    };
  }

  test("coalesce across positions, omitted record fields, map order and equal visible bytes", () => {
    const a = new Map([["x", { a: 1 }], ["y", { a: 2 }]]);
    const b = new Map([["y", { a: 2, b: undefined }], ["x", { a: 1, b: undefined }]]);
    const one = at(1, { a, values: new Array(1), view: Uint8Array.of(0, 7, 8).subarray(1) });
    const two = at(5, { a: b, values: new Array(1), view: Uint8Array.of(7, 8), option: undefined });
    for (const [first, second] of [[one, two], [two, one]] as const)
      assert.deepEqual(inspect({ first, second }), {
        members: [["inner", first.location!.line, "alpha"]], findings: [],
      });
  });

  test("distinguish a hole, a map value, binary content and view kind", () => {
    for (const [a, b] of [
      [new Array(1), [undefined]],
      [new Map([["item", { value: -0 }]]), new Map([["item", { value: 0 }]])],
      [Uint8Array.of(1, 2), Uint8Array.of(1, 3)],
      [Uint8Array.of(1), Int8Array.of(1)],
    ])
      assert.deepEqual(inspect({ uses: [at(1, { a }), at(3, { a: b }), at(4, { a })] }), {
        members: [["inner", 1, "alpha"]],
        findings: [["duplicate", ["uses", 1, "id"], [1, 3]]],
      });
  });

  test("keep the first nested and enclosing members and locate both conflicts", () => {
    const outer = (line: number, name: string) => at(line, { id: "outer", inside: at(line + 1, { name }) });
    assert.deepEqual(inspect({ uses: [outer(2, "first"), outer(7, "second"), outer(12, "first")] }), {
      members: [["inner", 3, "first"], ["outer", 2, "alpha"]],
      findings: [
        ["duplicate", ["uses", 1, "inside", "id"], [3, 8]],
        ["duplicate", ["uses", 1, "id"], [2, 7]],
      ],
    });
  });

  test("keep named list rows unique in either order with an inline definition", () => {
    for (const [fields, path] of [
      [{ rows: [at(1), at(2)] }, ["rows", 1, "id"]],
      [{ before: at(1), rows: [at(2)] }, ["rows", 0, "id"]],
      [{ rows: [at(1)], tail: at(2) }, ["tail", "id"]],
    ] as const)
      assert.deepEqual(inspect(fields), {
        members: [["inner", 1, "alpha"]], findings: [["duplicate", path, [1, 2]]],
      });
  });
});

const CONDITIONAL: DeclarationKinds = new Map([["sequence", {
  rows: { rows: { type: "row", choice: { field: "when", variable: "axis", admits: "option" } } },
}]]);

function choices(conditions: readonly unknown[], previous: ReadonlyMap<string, ICollection> = new Map(), move = 0) {
  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  const rows = conditions.map((when, index) => ({
    id: "shared", when, location: { file: "input.ts", line: index + 1 + move, column: 1 },
  }));
  const root = snapshotRoot(CONDITIONAL, previous, declare({ rows }), [], errors);
  return { root, findings: errors.map(({ kind, segments, sources }) =>
    [kind, segments, sources.map(({ line }) => line)]) };
}

test.each([8, 16])("finds the earliest admitted option among %i exclusive rows with linear probes", (count) => {
  const options = Array.from({ length: count }, (_, i) => "exclusive-" + i);
  const rows: unknown[] = options.map((option) => ({ axis: "size", option }));
  rows.push({ axis: "size", option: [options.at(-1), options[1]] }, []);
  let lookups = 0;
  let comparisons = 0;
  const get = Map.prototype.get;
  const has = Set.prototype.has;
  const relevant = (key: unknown): boolean => typeof key === "string" && key.startsWith("exclusive-");
  function measure() {
    try {
      Map.prototype.get = function (this: Map<unknown, unknown>, key: unknown) {
        if (relevant(key)) ++lookups;
        return get.call(this, key);
      };
      Set.prototype.has = function (this: Set<unknown>, key: unknown) {
        if (relevant(key)) ++comparisons;
        return has.call(this, key);
      };
      return choices(rows);
    } finally {
      Map.prototype.get = get;
      Set.prototype.has = has;
    }
  }
  const first = measure();
  assert.deepEqual(first.findings, [
    ["duplicate", ["rows", count, "id"], [2, count + 1]],
    ["duplicate", ["rows", count + 1, "id"], [1, count + 2]],
  ]);
  // One direct exclusion for the first pair, then one lookup per
  // insertion and per queried value. Pairwise comparisons alone cost 28/120.
  assert.ok(lookups + comparisons <= 2 * count + 1, JSON.stringify({ lookups, comparisons }));
  const previous = new Map([[collectionKey("sequence"), { members: new Map([["one", first.root.node]]) }]]);
  const moved = choices(rows, previous, 20);
  assert.deepEqual(moved.findings, choices(structuredClone(rows), new Map(), 20).findings);
  assert.notEqual(moved.root.positions, first.root.positions);
  assert.deepEqual(choices(rows, previous).findings, first.findings);
});

test("omitted variables, repeated tests and sparse sets keep the first compatible sibling", () => {
  const size = (option: unknown) => ({ axis: "size", option });
  const color = (option: unknown) => ({ axis: "color", option });
  const rows = [
    [size("small"), color("red")],
    [size("small"), color("blue")],
    size("large"),
    [size(["large", "small"]), color("blue")],
    [size("small"), color(["blue", "red"]), color("red")],
    [size("small"), color(new Array(2))],
    color([]),
    [],
  ];
  assert.deepEqual(choices(rows).findings, [
    ["duplicate", ["rows", 3, "id"], [2, 4]],
    ["duplicate", ["rows", 4, "id"], [1, 5]],
    ["range", ["rows", 5, "when"], [6]],
    ["range", ["rows", 6, "when"], [7]],
    ["duplicate", ["rows", 6, "id"], [3, 7]],
    ["duplicate", ["rows", 7, "id"], [1, 8]],
  ]);
});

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
