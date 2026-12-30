import assert from "node:assert/strict";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { test } from "vitest";

import type { ArchiveArray } from "./ArchiveArray";
import type { IArrayForm } from "./IArrayForm";
import { packArray } from "./packArray";
import { unpackArray } from "./unpackArray";

/** Count element reads at the boundary between a document and its compressor. */
function check(
  source: ArchiveArray,
  form: IArrayForm,
  accepted: boolean,
  limit: number,
): void {
  let reads: number = 0;
  const observed: ArchiveArray = new Proxy(source, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  });
  const packed = packArray(source.constructor.name, observed, form, deflateRawSync);
  assert.ok(packed);
  assert.equal(packed.reference.steps, accepted ? form.steps : undefined);
  assert.equal(packed.reference.stride ?? 1, form.stride ?? 1);
  assert.deepEqual(unpackArray(
    packed.bytes,
    { ...packed.reference, count: source.length },
    (bytes: Uint8Array): Uint8Array => inflateRawSync(bytes),
  ), source);
  assert.ok(reads <= limit, `${reads} element reads exceed ${limit}`);
}

test("packs each integer or exact step once, including partial tuples", (): void => {
  for (const n of [1024, 2048]) {
    const indices: Uint32Array = Uint32Array.from(
      { length: n }, (_, i) => [0xffffffff, 0, 1, 0x80000000][i % 4]!,
    );
    const weights: Float32Array = Float32Array.from(indices, (x) => (x & 255) / 255);
    const offsets: Float64Array = Float64Array.from(indices, (x) => (x | 0) / 8);
    for (const stride of [1, 3, n + 1]) {
      check(indices, { stride }, true, n);
      check(weights, { stride, steps: 255 }, true, n);
      check(offsets, { stride, steps: 8 }, true, n);
    }
  }
});

test("rejects the first inexact step and preserves the original bytes", (): void => {
  for (const value of [-0, 1 / 3, 2147483648, -2147483649]) {
    const samples: Float64Array = new Float64Array(512);
    samples[0] = value;
    check(samples, { stride: 3, steps: 1 }, false, 1);
    samples[0] = -2147483648;
    samples[1] = 2147483647;
    check(samples, { stride: 3, steps: 1 }, true, samples.length);
  }
});
