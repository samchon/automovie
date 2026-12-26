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
