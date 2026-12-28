import assert from "node:assert/strict";
import { test } from "vitest";

import { collectionKind } from "./collectionKind";

test("identifies intrinsic collection and buffer slots without host built-ins or prototype trust", (): void => {
  const nullMap = Object.setPrototypeOf(new Map([["a", 1]]), null);
  const plainMap = Object.setPrototypeOf(new Map([["b", 2]]), Object.prototype);
  const nullSet = Object.setPrototypeOf(new Set([1]), null);
  const nullBuf = Object.setPrototypeOf(new ArrayBuffer(8), null);
  const fakeMap = Object.create(Map.prototype);
  const fakeSet = Object.create(Set.prototype);
  const fakeBuf = Object.create(ArrayBuffer.prototype);

  assert.equal(collectionKind(new Map()), "map");
  assert.equal(collectionKind(nullMap), "map");
  assert.equal(collectionKind(plainMap), "map");
  assert.equal(collectionKind(new Set()), "set");
  assert.equal(collectionKind(nullSet), "set");
  assert.equal(collectionKind(new ArrayBuffer(4)), "buffer");
  assert.equal(collectionKind(nullBuf), "buffer");
  if (typeof SharedArrayBuffer !== "undefined")
    assert.equal(collectionKind(new SharedArrayBuffer(4)), "buffer");

  assert.equal(collectionKind({}), null);
  assert.equal(collectionKind([]), null);
  assert.equal(collectionKind(fakeMap), null);
  assert.equal(collectionKind(fakeSet), null);
  assert.equal(collectionKind(fakeBuf), null);

  // Never reaches Node built-ins via process.getBuiltinModule.
  const proc = globalThis.process as { getBuiltinModule?: unknown } | undefined;
  const original = proc?.getBuiltinModule;
  if (proc !== undefined && original !== undefined) {
    Object.defineProperty(proc, "getBuiltinModule", {
      configurable: true,
      value(): never {
        throw new Error("getBuiltinModule must not be called");
      },
    });
  }
  try {
    assert.equal(collectionKind(new Map()), "map");
    assert.equal(collectionKind({ a: 1 }), null);
  } finally {
    if (proc !== undefined && original !== undefined) {
      Object.defineProperty(proc, "getBuiltinModule", {
        configurable: true,
        value: original,
      });
    }
  }
});
