import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";

import { PLAIN_BUFFERS } from "./PLAIN_BUFFERS";
import { PLAIN_KINDS } from "./PLAIN_KINDS";
import { PLAIN_LARGE } from "./PLAIN_LARGE";
import { comparePlainKeys } from "./comparePlainKeys";
import { decodePlainContent } from "./decodePlainContent";
import { digestPlainContent } from "./digestPlainContent";
import { digestPlainPart } from "./digestPlainPart";
import { encodePlainContent } from "./encodePlainContent";

test("canonical identity preserves SameValue, field presence and boundaries", (): void => {
  const values: unknown[] = [
    undefined, null, false, true, 0, -0, NaN, "", "\ud800", "\ufffd", {}, { a: undefined },
    [], Array(1), [undefined], ["ab", "c"], ["a", "bc"], new Map(), 0n,
    new Float32Array([0]), new Float64Array([0]), new Uint8Array(4), new ArrayBuffer(4),
  ];
  assert.equal(new Set(values.map(digestPlainContent)).size, values.length);
  for (const count of [2, 24, 25, 60]) {
    const names: string[] = Array.from({ length: count }, (_, i: number): string => `n${(i * 7) % count}`);
    const record = (own: readonly string[]): unknown => Object.fromEntries(own.map((name) => [name, name]));
    const read = decodePlainContent(encodePlainContent(record(names)).bytes) as object;
    assert.deepEqual(Object.keys(read), [...names].sort((a, b) => (a < b ? -1 : 1)));
    assert.equal(digestPlainContent(record(names)), digestPlainContent(record([...names].reverse())));
  }
  assert.equal(digestPlainContent(new Map([[12, "a"], [2, "b"]])), digestPlainContent(new Map([[2, "b"], [12, "a"]])));
  assert.notEqual(digestPlainContent(new Float64Array([-0])), digestPlainContent(new Float64Array([0])));
  assert.equal(digestPlainContent(new Float32Array([NaN])), digestPlainContent(new Float32Array(new Uint32Array([0xffc00001]).buffer)));
  assert.equal(digestPlainContent(new Float64Array([NaN])), digestPlainContent(new Float64Array(new BigUint64Array([0xfff8000000000012n]).buffer)));
});

test("sparse map paths use slot presence only after the whole value order ties", () => {
  const hole = new Array<unknown>(1);
  const own = [undefined];
  const ordered = [
    [hole], [own],
    [hole, -0], [own, -0], [hole, 0], [own, 0],
    [hole, 1], [own, 1], [hole, 2], [own, 2],
    [hole, hole], [hole, own], [own, hole], [own, own],
  ];
  // Check both directions and every non-adjacent pair of this total order.
  for (const [i, a] of ordered.entries())
    for (const [j, b] of ordered.entries())
      assert.equal(Math.sign(comparePlainKeys(a, b)), Math.sign(i - j));
  assert.equal(comparePlainKeys([hole, hole], [Array(1), Array(1)]), 0);
  assert.equal(comparePlainKeys([own, own], [[undefined], [undefined]]), 0);
  assert.equal(comparePlainKeys([own], [hole, 0, 1]), -2);
  assert.equal(comparePlainKeys([hole, 2], [own, 1]), 1);
  const entries = [[hole, 1], [own, 2]] as const;
  const bytes = Uint8Array.of(9, 2, 7, 1, 0, 13, 1, 7, 1, 1, 13, 2);
  for (const pairs of [entries, [...entries].reverse()]) {
    const encoded = encodePlainContent(new Map<readonly unknown[], number>(pairs)).bytes;
    assert.deepEqual(encoded, bytes);
    assert.deepEqual(decodePlainContent(encoded), new Map<readonly unknown[], number>(entries));
  }
  assert.throws(() => encodePlainContent(new Map([[hole, 1], [Array(1), 2]])),
    /Duplicate structural map key/u);
});

test("map ordering reads slot values once and leaves losing suffixes untouched", () => {
  let reads = 0;
  const key = Object.defineProperty([undefined], 0, {
    get() { ++reads; return undefined; },
  });
  assert.equal(comparePlainKeys(key, Array(1)), 1);
  assert.equal(reads, 1);
  const inherited = Object.setPrototypeOf(Array(1), [7]);
  assert.equal(comparePlainKeys(inherited, [7]), 0);
  assert.equal(comparePlainKeys(Object.setPrototypeOf(Array(1), [undefined]), [undefined]), -1);
  const guarded = new Proxy([undefined, 1, 3], {
    getOwnPropertyDescriptor() { throw new Error("premature presence check"); },
    get(target, name, receiver) {
      if (name === "2") throw new Error("unneeded suffix");
      return Reflect.get(target, name, receiver);
    },
  });
  const sparse = new Array<number>(3);
  sparse[1] = 2;
  assert.equal(comparePlainKeys(guarded, sparse), -1);
});

test("Evaluate repeated plain record shapes and primitive key ordering", (): void => {
  for (const count of [16, 32]) {
    let shapes = 0, reads = 0, probes = 0;
    const rows = Array.from({ length: count }, (_, i) => new Proxy({
      get y() { ++reads; return i; },
      x: 0,
    }, {
      ownKeys(row) { ++shapes; return Reflect.ownKeys(row); },
    }));
    // Each x and y includes its own one-byte length, even after an identical shape.
    const records = rows.map((_, i) => [10, 2, 2, 120, 13, 0, 2, 121, 13, i]);
    const expected = Uint8Array.of(7, count, ...records.flat());
    const canonical = rows.map((_, i) => ({ x: 0, y: i }));
    const known = new Map<object, Uint8Array>();
    const kept = {
      get(item: object) {
        ++probes;
        const bytes = known.get(item);
        return bytes && { bytes, digest: null };
      },
    };
    assert.deepEqual(encodePlainContent([], undefined, kept).bytes, Uint8Array.of(7, 0));
    assert.deepEqual([shapes, reads, probes], [0, 0, 0]);
    const cold = encodePlainContent(rows, undefined, kept);
    assert.deepEqual(cold.bytes, expected);
    assert.deepEqual([shapes, reads, probes], [count, count, count]);
    assert.deepEqual([cold.owners.size, cold.parts.length], [0, 0]);
    assert.ok(cold.bytes.buffer.byteLength <= Math.max(256, expected.length * 2));
    assert.deepEqual(decodePlainContent(cold.bytes), canonical);
    assert.equal(digestPlainContent(canonical), `sha256:${createHash("sha256").update(expected).digest("hex")}`);
    assert.deepEqual(encodePlainContent(rows).bytes, expected);
    rows[0]!.x = 1;
    const edited = expected.slice();
    edited[7] = 1;
    assert.deepEqual(encodePlainContent(rows).bytes, edited);
    rows[0]!.x = 0;
    assert.deepEqual(encodePlainContent(rows).bytes, expected);
    assert.deepEqual([shapes, reads], [4 * count, 4 * count]);

    // A caller that already owns the list needs one lookup and no row traversal.
    shapes = reads = probes = 0;
    known.set(rows, cold.bytes.slice());
    for (const sibling of [0, 1, 0]) {
      const result = encodePlainContent([rows, sibling], undefined, kept);
      assert.deepEqual(result.bytes, Uint8Array.of(7, 2, ...expected, 13, sibling));
      assert.equal(result.parts.length, 1);
      assert.equal(result.parts[0]!.item, rows);
    }
    assert.deepEqual([shapes, reads, probes], [0, 0, 3]);
    assert.equal(known.get(rows)!.buffer.byteLength, expected.length);

    // With only individual rows retained, a changed field name invalidates one row.
    known.clear();
    rows.forEach((row, i) => known.set(row, Uint8Array.from(records[i]!)));
    probes = 0;
    const changed = [...rows.slice(0, -1), { get z() { ++reads; return 1; }, x: 0 }];
    const renamed = expected.slice();
    renamed.set([122, 13, 1], renamed.length - 3);
    const result = encodePlainContent(changed, undefined, kept);
    assert.deepEqual(result.bytes, renamed);
    assert.equal(result.parts.length, count - 1);
    assert.deepEqual(encodePlainContent(rows, undefined, kept).bytes, expected);
    assert.deepEqual([shapes, reads, probes], [0, 1, 2 * count]);

    // At 64 bytes per record, sharing the first field's spelling would also
    // move this list below the threshold for naming a part by digest.
    const field = "m".repeat(55);
    const large = canonical.map(({ y }) => ({ [field]: 0, y }));
    const spelling = Array.from(Buffer.from(field, "ascii"));
    const full = Uint8Array.of(7, count, ...canonical.flatMap(({ y }) =>
      [10, 2, 110, ...spelling, 13, 0, 2, 121, 13, y]));
    const digest = `sha256:${createHash("sha256").update(full).digest("hex")}`;
    assert.deepEqual(encodePlainContent(large).bytes, full);
    assert.equal(digestPlainPart(large, new Map()), digest);
    // Replacing each later length and spelling by a one-byte index saves 55 bytes.
    assert.ok(full.length - (count - 1) * spelling.length < PLAIN_LARGE);
    const named = encodePlainContent([large], undefined, new Map());
    assert.equal(named.parts[0]!.digest, digest);
    assert.equal(named.parts[0]!.item, large);

    const indices = canonical.map((_, i) => i);
    for (const text of [false, true]) {
      const entries = indices.map((i) => [text ? String.fromCharCode(65 + i) : i, i] as const);
      const visits: unknown[] = [];
      class ObservedMap extends Map<string | number, number> {
        override get(key: string | number) {
          visits.push(key);
          return super.get(key);
        }
      }
      const ordered = Uint8Array.of(9, count, ...indices.flatMap((i) =>
        text ? [6, 2, 65 + i, 13, i] : [13, i, 13, i]));
      const map = new ObservedMap([...entries].reverse());
      assert.deepEqual(encodePlainContent(map).bytes, ordered);
      assert.deepEqual(visits, entries.map(([key]) => key));
      assert.deepEqual(encodePlainContent(new Map(entries)).bytes, ordered);
    }

    // A custom iterator can expose equal primitive keys, even on a native Map.
    for (const key of ["duplicate", 7, NaN, { x: 0 }, ["path", 1]]) {
      const duplicate = Array.isArray(key) ? [...key] : key;
      const map = new Map<unknown, number>(indices.map((i) => [i - count, i] as const));
      const keys = [...map.keys()].slice(2);
      map.keys = () => [key, ...keys, duplicate].values();
      let gets = 0;
      map.get = () => ++gets;
      assert.throws(() => encodePlainContent(map), { name: "TypeError", message: "Duplicate structural map key" });
      assert.equal(gets, count - 1);
    }
    assert.throws(() => encodePlainContent(new Map([[["path"], 1], [["path"], 2]])),
      /Duplicate structural map key/u);
  }
});

test("a value that is no plain data is refused by its place", (): void => {
  class Shape {}
  const refuse: () => void = (): void => undefined;
  assert.throws(() => encodePlainContent({ options: { list: [1, refuse] } }), /function or symbol, at \/options\/list\/1$/u);
  assert.throws(() => encodePlainContent(new Map([["a", Symbol("b")]])), /function or symbol, at \/a$/u);
  assert.throws(() => encodePlainContent({ shape: new Shape() }), /plain content, at \/shape$/u);
  assert.throws(() => encodePlainContent(refuse), /function or symbol$/u);
});

test("identity observes a view while retention counts the entire owner once", (): void => {
  const data: Uint8Array = new Uint8Array([1, 2, 3, 4, 5]);
  assert.equal(digestPlainContent(data.subarray(1, 3)), digestPlainContent(new Uint8Array([2, 3])));
  assert.deepEqual([...encodePlainContent([data.subarray(1, 3), data.subarray(2)]).owners.values()], [5]);
});

test("a value is named by its content alone, whatever is known of its parts", (): void => {
  const known: Map<object, { readonly digest: string | null }> = new Map();
  const parts = (): readonly object[] => [
    { a: 1 }, new Float64Array(4), new Float64Array(126), new Float64Array(127), new Uint8Array(4096),
    Array.from({ length: 100 }, (_, i) => i / 8), { deep: { rows: new Float32Array(2000) } },
  ];
  const kept: readonly object[] = parts();
  for (const part of kept) known.set(part, { digest: digestPlainPart(part, known) });
  assert.deepEqual([...known.values()].map((one) => one.digest === null), [true, true, true, false, false, true, true]);
  const nameOf = (value: unknown): Uint8Array => encodePlainContent(value, undefined, known).bytes;
  for (const [i, plain] of parts().entries())
    for (const wrap of [(part: object): unknown => part, (part: object): unknown => ({ x: [part, 1] })])
      assert.deepEqual(nameOf(wrap(kept[i]!)), nameOf(wrap(plain)));
  // Two parts that differ in one number differ in their names too.
  const [one, other]: readonly [Float64Array, Float64Array] = [new Float64Array(200), new Float64Array(200)];
  other[7] = 1;
  assert.notDeepEqual(nameOf([one]), nameOf([other]));
  // Without known parts the bytes hold everything. A list, a buffer, the 12 letters of its type, 200 as two bytes.
  assert.equal(encodePlainContent([one]).bytes.length, 2 + 1 + (1 + 12) + 2 + 1600);
  assert.equal(nameOf([one]).length, 2 + 1 + 2 + "sha256:".length + 64);
});

/** The bytes are put together by hand, because every stored name of a value rests on them. */
test("the bytes and names of a value stay as they are stored", (): void => {
  const sha = (bytes: Uint8Array): string => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
  const text = (letters: string): number[] => {
    const size: number = 2 * letters.length;
    return [...size < 128 ? [size] : [size % 128 + 128, Math.floor(size / 128)], ...Buffer.from(letters, "latin1")];
  };
  const data: Float64Array = new Float64Array(200).fill(1);
  const buffer: Uint8Array = Uint8Array.from([PLAIN_KINDS.buffer,...text("Float64Array"), 200 % 128 + 128, 1,
    ...Array.from({ length: 200 }, () => [0, 0, 0, 0, 0, 0, 0xf0, 0x3f]).flat()]);
  const record = (inner: ArrayLike<number>): Uint8Array => Uint8Array.from([
    PLAIN_KINDS.record, 3, ...text("a"), PLAIN_KINDS.whole, 1, ...text("b"), PLAIN_KINDS.string, ...text("x"), ...text("data"), ...Array.from(inner),
  ]);
  const value = { b: "x", data, a: 1 };
  assert.deepEqual(encodePlainContent(value).bytes, record(buffer));
  assert.equal(digestPlainContent(value), sha(record(buffer)));
  const named: Uint8Array = Uint8Array.from([PLAIN_KINDS.digested,...text(sha(buffer))]);
  assert.deepEqual(encodePlainContent(value, undefined, new Map()).bytes, record(named));
  assert.equal(digestPlainPart(data, new Map()), sha(buffer));
});

test("a large object is read once however many places name it", (): void => {
  let reads: number = 0;
  const make = (): object => ({
    // Large by numbers of its own, because a long list would stand by its own digest.
    ...Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`n${i}`, i / 8])),
    get size(): number {
      return ++reads && 7;
    },
  });
  const place = (one: object, two: object, three: object): unknown => ({ one, list: [two, { deep: three }], tail: "end" });
  for (const kept of [undefined, new Map<object, never>()]) {
    const bytesOf = (value: unknown): Uint8Array => encodePlainContent(value, undefined, kept).bytes;
    reads = 0;
    const apart: Uint8Array = bytesOf(place(make(), make(), make()));
    assert.equal(reads, 3);
    const shared: object = make();
    reads = 0;
    assert.deepEqual(bytesOf(place(shared, shared, shared)), apart);
    assert.equal(reads, 1);
  }
});

/** The parts of one encoding are what `kept` needs, so nobody encodes a part again to know it. */
test("an encoding tells its named parts and the objects around them", (): void => {
  const data: Float64Array = new Float64Array(200);
  const shell = { data, n: 1 };
  // Large by its own rows, so the buffer in it needs no name of its own.
  const list = [{ rows: new Float32Array(400) }, ...Array.from({ length: 100 }, (_, i) => ({ at: i / 8 }))];
  const value = { again: data, list, plain: { a: 1 }, shell };
  const { bytes, parts } = encodePlainContent(value, undefined, new Map());
  assert.deepEqual(parts.map(({ first }) => first), [0, 1, 2, 2]);
  for (const [i, item] of [data, list, data, shell].entries()) assert.equal(parts[i]!.item, item);
  assert.deepEqual(encodePlainContent(value).parts, []);
  const known: Map<object, { readonly digest: string | null; readonly bytes?: Uint8Array }> = new Map(
    parts.map(({ item, digest, start, end }) => [item, digest === null ? { digest, bytes: bytes.slice(start, end) } : { digest }]),
  );
  assert.equal(known.get(data)!.digest, digestPlainPart(data, new Map()));
  for (const part of known.keys())
    assert.deepEqual(encodePlainContent([part], undefined, known).bytes, encodePlainContent([part], undefined, new Map()).bytes);
});

/**
 * 1. A kind, a length and a name take one byte each and one more for each letter. A small whole
 *    number takes one byte, any other number eight.
 * 2. A length or a number of seven bits a byte ends where its next byte begins.
 * 3. A letter beyond one byte widens its own text alone.
 */
test("names, lengths and whole numbers take the bytes that they need", (): void => {
  const size = (value: unknown): number => encodePlainContent(value).bytes.length;
  assert.equal(size({ x: 0, y: 1, z: 0.5 }), 2 + 3 * 2 + 2 + 2 + 9);
  assert.equal(size({ translation: { x: 0, y: 0, z: 0 } }), 2 + 12 + 2 + 3 * 4);
  for (const [value, bytes] of [
    [0, 2], [127, 2], [128, 3], [2 ** 14 - 1, 3], [2 ** 14, 4], [2 ** 28 - 1, 5],
    [2 ** 28, 9], [2 ** 32, 9], [-0, 9], [-1, 9], [0.5, 9], [Infinity, 9],
  ] as const) {
    const { bytes: written } = encodePlainContent(value);
    assert.equal(written.length, bytes, String(value));
    assert.ok(Object.is(decodePlainContent(written), value), String(value));
  }
  for (const [text, bytes] of [
    ["", 2], ["\u00ff".repeat(63), 65], ["a".repeat(64), 67], ["a\u0100", 6], ["a".repeat(300) + "\u0100", 605],
  ] as const) {
    const { bytes: written } = encodePlainContent([text, "tail"]);
    assert.equal(written.length, 2 + bytes + 6);
    assert.deepEqual(decodePlainContent(written), [text, "tail"]);
  }
  const long: readonly number[] = Array.from({ length: 200 }, (_, i) => i);
  assert.equal(size(long), 3 + 128 * 2 + 72 * 3);
  assert.deepEqual(decodePlainContent(encodePlainContent(long).bytes), long);
});

test("bytes that end within a length or state an endless one are refused", (): void => {
  for (const bytes of [[7], [7, 128], [7, 5, 2], [6, 9, 97], [13, ...Array<number>(12).fill(255), 0]])
    assert.throws(() => decodePlainContent(Uint8Array.from(bytes)), RangeError);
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
  const decoded = decodePlainContent(encodePlainContent(payload).bytes) as typeof payload;
  assert.equal(decoded.lone, "\ud800");
  assert.equal(decoded.longText, longText);
  assert.equal(Object.getPrototypeOf(decoded.protoRecord), Object.prototype);
  assert.equal(Object.getOwnPropertyDescriptor(decoded.protoRecord, "__proto__")?.value, "own-value");
  assert.equal(digestPlainContent(decoded), digestPlainContent(payload));
});

test("every type of number array comes back with its own type and content", (): void => {
  for (const [name, kind] of PLAIN_BUFFERS) {
    const bytes: Uint8Array<ArrayBuffer> = Uint8Array.from({ length: 16 }, (_, i) => i);
    if (name === "Float16Array" && !Reflect.has(globalThis, name)) {
      assert.throws(() => kind.create(bytes.buffer), /unavailable in this runtime/);
      continue;
    }
    const value: ArrayBuffer | ArrayBufferView = kind.create(bytes.buffer);
    const decoded: unknown = decodePlainContent(encodePlainContent(value).bytes);
    assert.equal(Object.prototype.toString.call(decoded), `[object ${name}]`);
    assert.deepEqual(decoded, value);
  }
});

test("an array read from a pooled Buffer owns its memory", (): void => {
  const value: Float64Array = new Float64Array([1.5, -2]);
  const encoded: Uint8Array = encodePlainContent(value).bytes;
  const pool: ArrayBuffer = new ArrayBuffer(encoded.length + 64);
  const pooled: Buffer = Buffer.from(pool, 3, encoded.length);
  pooled.set(encoded);
  const decoded = decodePlainContent(pooled) as Float64Array;
  new Uint8Array(pool).fill(255);
  assert.equal(decoded.buffer.byteLength, value.byteLength);
  assert.deepEqual(decoded, value);
});

test("encode detects depth-1 and depth-2 cycles while admitting shared diamond subgraphs", (): void => {
  const selfRef: Record<string, unknown> = { a: 1 };
  selfRef.self = selfRef;
  assert.throws(() => encodePlainContent(selfRef), /Recursive plain content/);

  const leaf: Record<string, unknown> = { x: 2 };
  const nestedCycle: Record<string, unknown> = { child: leaf };
  leaf.back = nestedCycle;
  assert.throws(() => encodePlainContent(nestedCycle), /Recursive plain content/);

  const shared = { tag: "diamond", values: [1, 2, 3] };
  const dag = { left: shared, right: shared, nested: [{ ref: shared }] };
  assert.equal(digestPlainContent(dag), digestPlainContent({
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
  const decoded = decodePlainContent(encodePlainContent(samples).bytes) as string[];
  assert.deepEqual(decoded, samples);
});

test("binary64 settlement respects the byte window and both fraction words", (): void => {
  const words = [
    0x7ff0000000000001n, 0x8000000000000000n, 0x7fefffffffffffffn,
    0x7ff0000000000000n, 0xfff0000000000000n, 0x7ff0000000000001n,
    0xfff1000000000000n, 0xfff0000000000001n,
  ];
  const view: DataView = new DataView(new ArrayBuffer(1 + 8 * words.length));
  words.forEach((word, i) => view.setBigUint64(1 + 8 * i, word, true));
  PLAIN_BUFFERS.get("Float64Array")!.settle!(view, 9, view.byteLength - 8);
  const canonical: bigint = 0x7ff8000000000000n;
  assert.deepEqual(
    words.map((_, i) => view.getBigUint64(1 + 8 * i, true)),
    [...words.slice(0, 5), canonical, canonical, words[7]],
  );
  const scalar: number = view.getFloat64(1, true);
  const encoded: Uint8Array = encodePlainContent(scalar).bytes;
  assert.equal(new DataView(encoded.buffer, encoded.byteOffset).getBigUint64(1, true), canonical);
});

test("decoding reserves each copied buffer once and transfers the actual backing store", () => {
  const original = [Uint16Array.of(1, 2), Float64Array.of(-0, 1)];
  const encoded = encodePlainContent(original).bytes;
  const refused = new Error("capacity");
  for (const stop of [0, 1, 2, 0]) {
    const sizes: number[] = [];
    const buffers: ArrayBufferLike[] = [];
    const read = () => decodePlainContent(encoded, (bytes) => {
      sizes.push(bytes);
      if (stop === sizes.length) throw refused;
      return (buffer) => {
        assert.equal(buffer.byteLength, bytes);
        assert.notEqual(buffer, encoded.buffer);
        buffers.push(buffer);
      };
    });
    if (stop) {
      assert.throws(read, (error) => error === refused);
      assert.equal(buffers.length, stop - 1);
    } else {
      const decoded = read();
      assert.ok(Array.isArray(decoded));
      assert.deepEqual(decoded, original);
      for (const [i, item] of decoded.entries()) {
        assert.ok(ArrayBuffer.isView(item));
        assert.equal(item.buffer, buffers[i]);
      }
    }
    assert.deepEqual(sizes, stop === 1 ? [4] : [4, 16]);
  }
});
