import assert from "node:assert/strict";
import { test } from "vitest";

import { BUFFERS } from "./BUFFERS";
import { decode } from "./decode";
import { digest } from "./digest";
import { digestPart } from "./digestPart";
import { encode } from "./encode";

test("canonical identity preserves SameValue, field presence and boundaries", (): void => {
  const values: unknown[] = [
    undefined, null, false, true, 0, -0, NaN, "", "\ud800", "\ufffd", {}, { a: undefined },
    [], Array(1), [undefined], ["ab", "c"], ["a", "bc"], new Map(), 0n,
    new Float32Array([0]), new Float64Array([0]), new Uint8Array(4), new ArrayBuffer(4),
  ];
  assert.equal(new Set(values.map(digest)).size, values.length);
  assert.equal(digest({ a: 1, b: 2 }), digest({ b: 2, a: 1 }));
  assert.equal(digest(new Map([[12, "a"], [2, "b"]])), digest(new Map([[2, "b"], [12, "a"]])));
  assert.notEqual(digest(new Float64Array([-0])), digest(new Float64Array([0])));
  assert.equal(digest(new Float32Array([NaN])), digest(new Float32Array(new Uint32Array([0xffc00001]).buffer)));
  assert.equal(digest(new Float64Array([NaN])), digest(new Float64Array(new BigUint64Array([0xfff8000000000012n]).buffer)));
});

test("identity observes a view while retention counts the entire owner once", (): void => {
  const data: Uint8Array = new Uint8Array([1, 2, 3, 4, 5]);
  assert.equal(digest(data.subarray(1, 3)), digest(new Uint8Array([2, 3])));
  assert.deepEqual([...encode([data.subarray(1, 3), data.subarray(2)]).owners.values()], [5]);
});

test("a value is named by its content alone, whatever is known of its parts", (): void => {
  const known: Map<object, { readonly digest: string | null }> = new Map();
  const parts = (): readonly object[] => [
    { a: 1 }, new Float64Array(4), new Float64Array(122), new Float64Array(123), new Uint8Array(4096),
    Array.from({ length: 100 }, (_, i) => i), { deep: { rows: new Float32Array(2000) } },
  ];
  const kept: readonly object[] = parts();
  for (const part of kept) known.set(part, { digest: digestPart(part, known) });
  assert.deepEqual([...known.values()].map((one) => one.digest === null), [true, true, true, false, false, true, true]);
  const nameOf = (value: unknown): Uint8Array => encode(value, undefined, known).bytes;
  for (const [i, plain] of parts().entries())
    for (const wrap of [(part: object): unknown => part, (part: object): unknown => ({ x: [part, 1] })])
      assert.deepEqual(nameOf(wrap(kept[i]!)), nameOf(wrap(plain)));
  // Two parts that differ in one number differ in their names too.
  const [one, other]: readonly [Float64Array, Float64Array] = [new Float64Array(200), new Float64Array(200)];
  other[7] = 1;
  assert.notDeepEqual(nameOf([one]), nameOf([other]));
  // Without known parts the bytes hold everything.
  assert.equal(encode([one]).overhead, encode([new Float64Array(1)]).overhead);
  assert.ok(nameOf([one]).length < 256);
});

test("decode preserves lone surrogates, long strings, __proto__ own keys and typed arrays", (): void => {
  const longText: string = "a\ud800b".repeat(2000);
  const protoRecord: Record<string, unknown> = Object.defineProperty(
    { z: 1, a: 2 },
    "__proto__",
    { value: "own-value", writable: true, enumerable: true, configurable: true },
  );
  const payload = {
    lone: "\ud800",
    longText,
    protoRecord,
    f32: new Float32Array([1.5, -0, NaN]),
    f64: new Float64Array([2.5, -0, NaN]),
  };
  const decoded = decode(encode(payload).bytes) as typeof payload;
  assert.equal(decoded.lone, "\ud800");
  assert.equal(decoded.longText, longText);
  assert.equal(Object.getPrototypeOf(decoded.protoRecord), Object.prototype);
  assert.equal(Object.getOwnPropertyDescriptor(decoded.protoRecord, "__proto__")?.value, "own-value");
  assert.equal(digest(decoded), digest(payload));
});

test("every type of number array comes back with its own type and content", (): void => {
  for (const [name, kind] of BUFFERS) {
    const bytes: Uint8Array<ArrayBuffer> = Uint8Array.from({ length: 16 }, (_, i) => i);
    if (name === "Float16Array" && !Reflect.has(globalThis, name)) {
      assert.throws(() => kind.create(bytes.buffer), /unavailable in this runtime/);
      continue;
    }
    const value: ArrayBuffer | ArrayBufferView = kind.create(bytes.buffer);
    const decoded: unknown = decode(encode(value).bytes);
    assert.equal(Object.prototype.toString.call(decoded), `[object ${name}]`);
    assert.deepEqual(decoded, value);
  }
});

test("an array read from a pooled Buffer owns its memory", (): void => {
  const value: Float64Array = new Float64Array([1.5, -2]);
  const encoded: Uint8Array = encode(value).bytes;
  const pool: ArrayBuffer = new ArrayBuffer(encoded.length + 64);
  const pooled: Buffer = Buffer.from(pool, 3, encoded.length);
  pooled.set(encoded);
  const decoded = decode(pooled) as Float64Array;
  new Uint8Array(pool).fill(255);
  assert.equal(decoded.buffer.byteLength, value.byteLength);
  assert.deepEqual(decoded, value);
});

test("encode detects depth-1 and depth-2 cycles while admitting shared diamond subgraphs", (): void => {
  const selfRef: Record<string, unknown> = { a: 1 };
  selfRef.self = selfRef;
  assert.throws(() => encode(selfRef), /Recursive compiler data/);

  const leaf: Record<string, unknown> = { x: 2 };
  const nestedCycle: Record<string, unknown> = { child: leaf };
  leaf.back = nestedCycle;
  assert.throws(() => encode(nestedCycle), /Recursive compiler data/);

  const shared = { tag: "diamond", values: [1, 2, 3] };
  const dag = { left: shared, right: shared, nested: [{ ref: shared }] };
  assert.equal(digest(dag), digest({
    left: { tag: "diamond", values: [1, 2, 3] },
    right: { tag: "diamond", values: [1, 2, 3] },
    nested: [{ ref: { tag: "diamond", values: [1, 2, 3] } }],
  }));
});

test("decode round-trips every short string length 0..16 including lone surrogates", (): void => {
  const samples: string[] = [];
  for (let len: number = 0; len <= 16; ++len) {
    let text: string = "";
    for (let i: number = 0; i < len; ++i)
      text += i % 3 === 0 ? "\ud800" : String.fromCharCode(0x61 + i);
    samples.push(text);
  }
  const decoded = decode(encode(samples).bytes) as string[];
  assert.deepEqual(decoded, samples);
});
