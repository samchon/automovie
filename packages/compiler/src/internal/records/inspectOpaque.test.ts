import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectOpaque } from "./inspectOpaque";

test("opaque buffer probes follow distinct storage even with multiple views and cycles", (): void => {
  const backing: ArrayBuffer = new ArrayBuffer(64);
  const typed: Uint8Array = new Uint8Array(backing, 8, 16);
  const view: DataView = new DataView(backing, 4, 8);
  const owner: object[] = [typed, view, typed, (): void => {}];
  owner.push(owner);
  const handles: WeakSet<object> = new WeakSet();
  const probes: object[] = [];
  const measure = (): number => inspectOpaque(
    { handles, kept: new Map() }, owner, (value: object): void => {
      probes.push(value);
    },
  );
  const first: number = measure();
  assert.equal(probes.length, 1);
  assert.equal(probes[0], backing);
  const other: ArrayBuffer = new ArrayBuffer(8);
  owner.push([new DataView(other)]);
  probes.length = 0;
  assert.ok(measure() > first);
  assert.equal(probes.length, 2);
  assert.ok(probes.includes(backing) && probes.includes(other));
  const handle: object = {};
  handles.add(handle);
  Object.defineProperty(view, Symbol(), { value: handle });
  assert.throws(measure, /A query handle escaped its request/u);
});

test("an opaque answer costs its values, and no collection is probed for a buffer", (): void => {
  const probes: object[] = [];
  const handles: WeakSet<object> = new WeakSet();
  const measure = (answer: unknown): number => {
    probes.length = 0;
    return inspectOpaque({ handles, kept: new Map() }, answer, (value: object): void => {
      probes.push(value);
    });
  };
  // Eight bytes for each value and reference, and two for each letter and digit.
  assert.equal(measure([1, true, null, undefined, "ab", 12n]), 8 + 6 * 8 + 4 + 4);
  assert.equal(measure(new Map<string, unknown>([["a", 1], ["bc", new Set([2, 3])]])), 8 + 4 * 8 + 6 + 2 * 8);
  assert.deepEqual(probes, []);
  // A record with a field is none, but an empty one may be a buffer under the prototype of a record.
  assert.equal(measure({ near: 1 }), 16);
  assert.deepEqual(probes, []);
  const hidden: object = Object.setPrototypeOf(new ArrayBuffer(8), Object.prototype) as object;
  assert.equal(measure([hidden]), 16);
  assert.deepEqual(probes, [hidden]);

  // A typed array costs its reference and that of its buffer, and each name beside its numbers.
  const numbers: Float64Array = new Float64Array(5);
  assert.equal(measure(numbers), 16);
  const handle: object = {};
  handles.add(handle);
  assert.equal(measure(Object.assign(numbers, { label: 1 })), 24);
  assert.throws(
    (): number => measure(Object.assign(numbers, { owner: handle })),
    /A query handle escaped its request/u,
  );
});


test("fields cannot hide a retained buffer or a query handle inside a collection", () => {
  for (const prototype of [null, Object.prototype]) {
    const hide = (one: object): object => Object.setPrototypeOf(Object.assign(one, { x: 2 }), prototype);
    const handle = {};
    const storage = hide(new ArrayBuffer(65536));
    const store = { handles: new WeakSet([handle]), kept: new Map() };
    const found: object[] = [];
    const account = (value: object) => inspectOpaque(store, value, (owner) => { found.push(owner); });
    assert.equal(account(storage), 16);
    assert.deepEqual(found, [storage]);
    assert.throws(() => account(hide(new Set([handle]))), /query handle escaped/u);
    assert.throws(() => account(hide(new Map([[handle, true]]))), /query handle escaped/u);
  }
});
