import assert from "node:assert/strict";
import { test } from "vitest";

import { copyPlainContent } from "./copyPlainContent";

test("a copy equals the general one, and nobody writes through it", (): void => {
  const named: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  Object.defineProperty(named, "__proto__", { value: { deep: [1] }, enumerable: true });
  const value = Object.freeze({
    text: "a", none: null, missing: undefined, zero: -0,
    list: Object.freeze([1, [2, { x: 3 }], undefined]), holes: Array(2),
    view: Float64Array.of(1, 2), map: new Map([["a", { b: 1 }]]), named,
  });
  const copy = copyPlainContent(value);
  assert.deepStrictEqual(copy, structuredClone(value));
  assert.equal(0 in copy.holes, false);
  (copy.list[1] as [number, { x: number }])[1].x = 9;
  copy.view[0] = 9;
  copy.map.get("a")!.b = 9;
  assert.deepEqual([(value.list[1] as [number, { x: number }])[1].x, value.view[0], value.map.get("a")!.b], [3, 1, 1]);
  assert.throws(() => copyPlainContent({ call: (): void => undefined }), { name: "DataCloneError" });
});

test("a corner that a face and the list of corners hold stays one corner", (): void => {
  const corners = [{ x: 0 }, { x: 1 }];
  const copy = copyPlainContent({ corners, faces: [{ loop: [corners[1], corners[0]] }] });
  assert.equal(copy.faces[0]!.loop[0], copy.corners[1]);
  assert.equal(copy.faces[0]!.loop[1], copy.corners[0]);
  assert.notEqual(copy.corners[0], corners[0]);
});

test("a large part that several places hold is copied once, and a shared one not at all", (): void => {
  let reads: number = 0;
  const large = {
    numbers: Array.from({ length: 100 }, (_, i) => i),
    get name(): string {
      ++reads;
      return "";
    },
  };
  const drawing = { corners: [1, 2, 3] };
  const { a, b, c } = copyPlainContent({ a: [large], b: { large }, c: [drawing] }, new Set([drawing]));
  assert.equal(reads, 1);
  assert.equal(a[0], b.large);
  assert.notEqual(a[0], large);
  assert.equal(c[0], drawing);
});
