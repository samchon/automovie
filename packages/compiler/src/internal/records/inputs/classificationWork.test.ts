import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test } from "vitest";

import { box } from "../../test/box";
import { createDatabase } from "../createDatabase";
import { admitRoot } from "./admitRoot";
import type { IBrands } from "./IBrands";
import type { DeclarationKinds } from "./DeclarationKinds";
import { inputKind } from "./inputKind";

function countingBrands(): {
  readonly brands: IBrands;
  readonly counts: Record<string, number>;
} {
  const counts: Record<string, number> = { map: 0, set: 0, any: 0, ordinary: 0, shared: 0 };
  const brands: IBrands = {
    isMap(item) { ++counts.map!; return types.isMap(item); },
    isSet(item) { ++counts.set!; return types.isSet(item); },
    isAnyArrayBuffer(item) { ++counts.any!; return types.isAnyArrayBuffer(item); },
    isArrayBuffer(item) { ++counts.ordinary!; return types.isArrayBuffer(item); },
    isSharedArrayBuffer(item) { ++counts.shared!; return types.isSharedArrayBuffer(item); },
  };
  return { brands, counts };
}

test("inputKind caches classification per object and admitRoot reports unsupported records", () => {
  const { brands, counts } = countingBrands();
  const known = new WeakMap<object, ReturnType<typeof inputKind>>();
  const plain = { type: "fruit", id: "one", extra: { a: 1 } };
  assert.equal(inputKind(plain, brands, known), null);
  assert.deepEqual(
    [counts.map, counts.set, counts.any],
    [1, 1, 1],
  );
  assert.equal(inputKind(plain, brands, known), null);
  assert.deepEqual([counts.map, counts.set, counts.any], [1, 1, 1]);
  const map = new Map();
  assert.equal(inputKind(map, brands, known), "map");
  assert.deepEqual([counts.map, counts.set, counts.any], [2, 1, 1]);
  const set = new Set();
  assert.equal(inputKind(set, brands, known), "set");
  assert.deepEqual([counts.map, counts.set, counts.any], [3, 2, 1]);
  const buffer = new ArrayBuffer(8);
  assert.equal(inputKind(buffer, brands, known), "buffer");
  assert.ok(counts.any >= 2);

  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  const firstKnown = new WeakMap<object, ReturnType<typeof inputKind>>();
  const record = { type: "fruit", id: "one" };
  assert.deepEqual(admitRoot(record, [], errors, brands, firstKnown), { type: "fruit", id: "one" });
  assert.equal(errors.length, 0);
  const afterFirst = { ...counts };
  assert.deepEqual(admitRoot(record, [], errors, brands, firstKnown), { type: "fruit", id: "one" });
  assert.deepEqual(counts, afterFirst);
  assert.equal(admitRoot(new Map() as never, ["bad"], errors, brands, firstKnown), undefined);
  assert.equal(errors.length, 1);
  const firstError = errors[0] as IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>;
  assert.deepEqual({
    kind: firstError.kind,
    segments: firstError.segments,
    path: firstError.path,
    value: firstError.value,
    expected: firstError.expected,
    reason: firstError.reason,
    fix: firstError.fix,
  }, {
    kind: "unsupported",
    segments: ["bad"],
    path: "$.bad",
    value: null,
    expected: "A declaration record",
    reason: "Only a record can own a declaration.",
    fix: "Supply a plain record with a declaration type and id.",
  });
});

test("narrow and full admission classify each distinct object once and keep findings order", () => {
  const kinds: DeclarationKinds = new Map([["fruit", {}]]);
  const shared = { a: 1 };
  const node = (id: string): IAutoMovieDeclaration =>
    ({ type: "fruit", id, first: shared, second: shared }) as unknown as IAutoMovieDeclaration;
  const { brands, counts } = countingBrands();
  const db = createDatabase({ brands }, kinds);
  const fresh = createDatabase({}, kinds);
  try {
    const first = db.submit("", [node("one")]);
    assert.ok(first.success);
    // Root plus the shared nested record: two distinct plain objects, three probes each.
    assert.deepEqual([counts.map, counts.set, counts.any], [2, 2, 2]);
    assert.deepEqual(first, fresh.submit("", [node("one")]));
    const beforeRepeat = { ...counts };
    assert.deepEqual(db.submit("", [node("two")]), fresh.submit("", [node("two")]));
    assert.deepEqual(
      [counts.map! - beforeRepeat.map!, counts.set! - beforeRepeat.set!, counts.any! - beforeRepeat.any!],
      [2, 2, 2],
    );
    const many = Array.from({ length: 8 }, (_, i) => node("many-" + i));
    const beforeMany = { ...counts };
    assert.ok(db.submit("", many).success);
    // Eight roots plus one shared nested object classified once each in this pass.
    assert.deepEqual(
      [counts.map! - beforeMany.map!, counts.set! - beforeMany.set!, counts.any! - beforeMany.any!],
      [9, 9, 9],
    );
  } finally {
    db.close();
    fresh.close();
  }
});

test("an early unsupported input leaves later duplicate diagnostics in order", () => {
  const { brands, counts } = countingBrands();
  const locA = { file: "a.ts", line: 2, column: 1 };
  const locB = { file: "b.ts", line: 3, column: 1 };
  const base = box();
  const part = base.parts[0]!;
  const duplicate = { ...base, parts: [{ ...part, location: locA }, { ...part, location: locB }] };
  const nodes: readonly IAutoMovieDeclaration[] = [
    new Map() as unknown as IAutoMovieDeclaration,
    duplicate,
  ];
  const db = createDatabase({ brands });
  const fresh = createDatabase();
  try {
    const actual = db.submit("", nodes);
    const expected = fresh.submit("", [
      new Map() as unknown as IAutoMovieDeclaration,
      duplicate,
    ]);
    assert.deepEqual(actual, expected);
    assert.ok(!actual.success);
    assert.deepEqual(actual.errors.map(({ kind, segments, sources }) => ({
      kind,
      segments,
      sources: sources.map(({ file, line }) => [file, line]),
    })), [
      { kind: "unsupported", segments: [0], sources: [] },
      { kind: "duplicate", segments: [1, "parts", 1, "id"], sources: [["a.ts", 2], ["b.ts", 3]] },
    ]);
    assert.ok(counts.map > 0);
  } finally {
    db.close();
    fresh.close();
  }
});
