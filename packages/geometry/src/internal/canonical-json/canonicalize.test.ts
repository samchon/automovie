import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryCanonicalJsonError } from "../../text/AutoMovieGeometryCanonicalJsonError";
import { makeRng } from "../test/engine/makeRng";
import { canonicalize } from "./canonicalize";

/** An encoder over the host's sort and leaf forms, with no check of what it reads. */
function encodeApart(value: unknown): string | undefined {
  if (Array.isArray(value)) return `[${value.map((item: unknown): string => encodeApart(item) ?? "null").join()}]`;
  if (typeof value !== "object" || value === null) return JSON.stringify(value);
  return `{${Object.keys(value)
    .sort()
    .flatMap((key: string): string[] => {
      const text: string | undefined = encodeApart((value as Record<string, unknown>)[key]);
      return text === undefined ? [] : [`${JSON.stringify(key)}:${text}`];
    })
    .join()}}`;
}

test("agrees with the published examples of RFC 8785", (): void => {
  // Section 3.2.2, whose input is read by the host.
  assert.equal(
    canonicalize(
      JSON.parse(
        String.raw`{"numbers":[333333333.33333329,1E30,4.50,2e-3,0.000000000000000000000000001],"string":"\u20ac$\u000F\u000aA'\u0042\u0022\u005c\\\"\/","literals":[null,true,false]}`,
      ),
    ),
    String.raw`{"literals":[null,true,false],"numbers":[333333333.3333333,1e+30,4.5,0.002,1e-27],"string":"€$\u000f\nA'B\"\\\\\"/"}`,
  );
  // Section 3.2.3, in the order that it gives.
  const order: readonly string[] = ["\r", "1", "\u0080", "\u00f6", "\u20ac", "\ud83d\ude00", "\ufb33"];
  const text: string = canonicalize(Object.fromEntries([...order].reverse().map((key: string) => [key, 0])));
  assert.equal(text, `{${order.map((key: string): string => `${JSON.stringify(key)}:0`).join()}}`);
  // Appendix B, by the bits of each number.
  for (const [bits, expected] of [
    [0x8000000000000000n, "0"],
    [0x0000000000000001n, "5e-324"],
    [0xffefffffffffffffn, "-1.7976931348623157e+308"],
    [0x4430000000000000n, "295147905179352830000"],
    [0x44b52d02c7e14af5n, "9.999999999999997e+22"],
    [0x444b1ae4d6e2ef4fn, "999999999999999900000"],
    [0x444b1ae4d6e2ef50n, "1e+21"],
    [0x3eb0c6f7a0b5ed8cn, "9.999999999999997e-7"],
    [0x3eb0c6f7a0b5ed8dn, "0.000001"],
  ] as const)
    assert.equal(canonicalize(new Float64Array(BigUint64Array.of(bits).buffer)[0]), expected);
});

test("agrees with an encoder apart from it on generated values, in any order of their members", (): void => {
  const draw: () => number = makeRng(20261231);
  const pick = (count: number): number => Math.floor(draw() * count);
  const letters: readonly string[] = ["a", "B", "1", "\u00e9", "\u20ac", "\ufb33", "\ud83d\ude00", "\n", '"', "\\", "\u2028"];
  const word = (): string => Array.from({ length: pick(4) }, (): string => letters[pick(letters.length)]!).join("");
  function make(depth: number): unknown {
    switch (pick(depth === 0 ? 5 : 8)) {
      case 0:
        return [null, true, false, undefined][pick(4)];
      case 1:
        return [Infinity, -0, 1 / 3][pick(3)];
      case 2:
        return word();
      case 3:
        return pick(2 ** 32) - 2 ** 31;
      case 4:
        return (draw() - 0.5) * 10 ** (pick(60) - 30);
      case 5:
        return Array.from({ length: pick(5) }, (): unknown => make(depth - 1));
      default:
        return Object.fromEntries(Array.from({ length: pick(6) }, (): [string, unknown] => [word(), make(depth - 1)]));
    }
  }
  function reverse(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(reverse);
    if (typeof value !== "object" || value === null) return value;
    return Object.fromEntries(
      Object.entries(value).reverse().map(([key, own]: [string, unknown]): [string, unknown] => [key, reverse(own)]),
    );
  }
  for (let i: number = 0; i < 400; ++i) {
    const value: readonly unknown[] = [make(4)];
    const text: string = canonicalize(value);
    assert.equal(text, encodeApart(value));
    assert.equal(canonicalize(reverse(value)), text);
  }
});

test("reads each slot and member once, and a mesh stream without descriptors", (): void => {
  for (const count of [16, 32]) {
    let reads: number = 0;
    /** The value with a count of every way to ask for one of its own entries. */
    function watch<T extends object>(value: T): T {
      const own = (key: PropertyKey): void => {
        if (Object.hasOwn(value, key) && key !== "length") ++reads;
      };
      return new Proxy(value, {
        has: (target, key) => (own(key), Reflect.has(target, key)),
        get: (target, key) => (own(key), Reflect.get(target, key) as unknown),
        getOwnPropertyDescriptor: (target, key) => (own(key), Reflect.getOwnPropertyDescriptor(target, key)),
      });
    }
    const spend = (act: () => unknown): number => {
      reads = 0;
      act();
      return reads;
    };
    const list: readonly number[] = watch(Array.from({ length: count }, (_: unknown, i: number): number => i));
    assert.ok(spend(() => canonicalize(list)) <= count);
    // Asking whether a slot is there before reading it, as the host's map does.
    assert.ok(spend(() => JSON.stringify(list.map((item: number): number => item))) > count);

    const record: Readonly<Record<string, number>> = watch(
      Object.fromEntries(Array.from({ length: count }, (_: unknown, i: number): [string, number] => [`k${i}`, i])),
    );
    // Listing the members asks for each once to see whether it is enumerable.
    assert.ok(spend(() => canonicalize(record)) <= 2 * count);
    assert.ok(
      spend(() => Object.keys(record).filter((key) => "value" in Object.getOwnPropertyDescriptor(record, key)!).map((key) => record[key])) >
        2 * count,
    );

    const original: typeof Object.getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
    const plain: readonly number[] = Array.from({ length: count }, (_: unknown, i: number): number => i / 4);
    const stream: Float32Array = Float32Array.from(plain);
    let described: number = 0;
    let texts: readonly string[] = [];
    Object.getOwnPropertyDescriptor = (target: unknown, key: PropertyKey): PropertyDescriptor | undefined => {
      if (target === plain || target === stream) ++described;
      return original(target, key);
    };
    try {
      texts = [canonicalize(stream)];
      assert.equal(described, 0);
      texts = [...texts, canonicalize(plain)];
    } finally {
      Object.getOwnPropertyDescriptor = original;
    }
    assert.equal(texts[0], texts[1]);
    assert.equal(described, count);
  }
});

describe("canonicalize", (): void => {
  test("encodes a value as JSON with members in code-unit order and absent members left out", (): void => {
    assert.deepEqual(canonicalize({ b: 1, a: 2 }), '{"a":2,"b":1}', "members sort by code unit");
    assert.deepEqual(canonicalize({
        skip: undefined,
        list: [1, undefined],
      }), '{"list":[1,null]}', "an undefined member is omitted and an undefined slot is null");
    assert.deepEqual(canonicalize({
        t: true,
        n: null,
        s: "x",
        o: { k: [0.5] },
      }), '{"n":null,"o":{"k":[0.5]},"s":"x","t":true}', "scalars and nesting encode as JSON");
    assert.deepEqual(
      canonicalize([Float32Array.of(0.5, -0, NaN), Uint16Array.of(7), Uint32Array.of()]),
      "[[0.5,0,null],[7],[]]",
      "a mesh stream has the text of a plain array of equal numbers",
    );
    function refusal(value: unknown): string | null {
      try {
        canonicalize(value);
        return null;
      } catch (error) {
        return error instanceof AutoMovieGeometryCanonicalJsonError
          ? `${error.code}|${error.name}|${error.category}|${error.message.startsWith(`AutoMovie canonical JSON refused ${error.category}: `)}`
          : "other";
      }
    }
    const cycle: { self?: unknown } = {};
    cycle.self = cycle;
    assert.deepEqual([refusal(new Date(0)), refusal(cycle)], [
        "automovie-canonical-json-invalid|AutoMovieCanonicalJsonError|non-plain-container|true",
        "automovie-canonical-json-invalid|AutoMovieCanonicalJsonError|cyclic-value|true",
      ], "a date is non-plain and a cycle is cyclic");
  });
});
