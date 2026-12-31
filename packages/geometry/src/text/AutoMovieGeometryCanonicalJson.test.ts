import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";
import { AutoMovieGeometryTextDigest } from "./AutoMovieGeometryTextDigest";
import { AutoMovieGeometryCanonicalJson } from "./AutoMovieGeometryCanonicalJson";
import { AutoMovieGeometryCanonicalJsonError } from "./AutoMovieGeometryCanonicalJsonError";

describe("AutoMovieGeometryCanonicalJson", (): void => {
  /**
   * Canonical JSON v2 has one implementation and one identity on every runtime.
   *
   * The engine owns the canonicalizer and a pure SHA-256 so a browser viewer can
   * identify an edit without a Node built-in, while Node hosts can hash those
   * bytes through `node:crypto`. The two paths are one identity only when their
   * bytes and their hash agree, so every expectation here comes from outside both
   * implementations: the FIPS 180-4 example digests, canonical text written by
   * hand from the protocol rules, and `node:crypto` over those hand-written
   * bytes.
   *
   * Scenarios:
   *
   * 1. The pure digest reproduces the FIPS 180-4 example digests for the empty
   *    message, `abc`, and the 56-byte two-block message.
   * 2. For canonical inputs whose UTF-8 text is exactly 2, 55, 56, 63, 64 and 65
   *    bytes, including two-, three- and four-byte scalars that straddle a block
   *    boundary, the engine text equals the hand-written text, and the pure
   *    digest and `node:crypto` over the hand-written bytes are one digest. Two
   *    further cases fix non-ASCII member order and a nested value whose numbers
   *    include negative zero and an exponent. Each arranged byte length is
   *    checked first, so a case that missed its boundary fails instead of passing
   *    elsewhere.
   * 3. Members follow UTF-16 code-unit order rather than insertion order or
   *    collation, an absent member changes neither text nor digest, and a changed
   *    member value changes the digest (the negative twin).
   * 4. A refused container and a non-finite scalar throw the canonical error class
   *    with distinct categories, while an unrelated `TypeError` is not that
   *    class.
   */
  test("Canonical JSON v2 has one implementation and one identity on every runtime", (): void => {
    function nodeDigest(text: string): `sha256:${string}` {
      return `sha256:${createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")}`;
    }

    assert.deepEqual([
        AutoMovieGeometryTextDigest.sha256(""),
        AutoMovieGeometryTextDigest.sha256("abc"),
        AutoMovieGeometryTextDigest.sha256(
          "abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq",
        ),
      ], [
        "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
        "sha256:248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1",
      ], "the pure digest reproduces the FIPS 180-4 example digests");

    const cases: Array<{ value: unknown; text: string; bytes: number }> = [
      { value: "", text: '""', bytes: 2 },
      { value: {}, text: "{}", bytes: 2 },
      { value: [], text: "[]", bytes: 2 },
      { value: "x".repeat(53), text: `"${"x".repeat(53)}"`, bytes: 55 },
      { value: "x".repeat(54), text: `"${"x".repeat(54)}"`, bytes: 56 },
      { value: "x".repeat(61), text: `"${"x".repeat(61)}"`, bytes: 63 },
      { value: "x".repeat(62), text: `"${"x".repeat(62)}"`, bytes: 64 },
      { value: "x".repeat(63), text: `"${"x".repeat(63)}"`, bytes: 65 },
      {
        value: `${"é".repeat(26)}x`,
        text: `"${"é".repeat(26)}x"`,
        bytes: 55,
      },
      { value: "가".repeat(18), text: `"${"가".repeat(18)}"`, bytes: 56 },
      {
        value: `${"😀".repeat(15)}ab`,
        text: `"${"😀".repeat(15)}ab"`,
        bytes: 64,
      },
      {
        value: { 키: "값", b: "😀", a: "é" },
        text: '{"a":"é","b":"😀","키":"값"}',
        bytes: 33,
      },
      {
        value: { z: [1, -0, 1.5e-7, null, true], m: { y: false } },
        text: '{"m":{"y":false},"z":[1,0,1.5e-7,null,true]}',
        bytes: 44,
      },
    ];
    assert.deepEqual(cases.map((item: (typeof cases)[number]): number =>
        Buffer.byteLength(item.text, "utf8"),
      ), cases.map((item: (typeof cases)[number]): number => item.bytes), "every case is arranged at its intended UTF-8 byte length");
    assert.deepEqual(cases.map((item: (typeof cases)[number]): string =>
        AutoMovieGeometryCanonicalJson.canonicalize(item.value),
      ), cases.map((item: (typeof cases)[number]): string => item.text), "the engine text is the hand-written canonical text");
    assert.deepEqual(cases.map((item: (typeof cases)[number]): string =>
        AutoMovieGeometryTextDigest.sha256(
          AutoMovieGeometryCanonicalJson.canonicalize(item.value),
        ),
      ), cases.map((item: (typeof cases)[number]): string => nodeDigest(item.text)), "the pure engine digest equals node:crypto over the hand-written bytes");

    assert.deepEqual({
        text: AutoMovieGeometryCanonicalJson.canonicalize({
          a: 2,
          ä: 4,
          B: 1,
          Z: 3,
        }),
        omitted:
          AutoMovieGeometryTextDigest.sha256(
            AutoMovieGeometryCanonicalJson.canonicalize({ skip: undefined, a: 1 }),
          ) === nodeDigest('{"a":1}'),
        changed:
          AutoMovieGeometryTextDigest.sha256(
            AutoMovieGeometryCanonicalJson.canonicalize({ a: 2 }),
          ) === nodeDigest('{"a":1}'),
      }, { text: '{"B":1,"Z":3,"a":2,"ä":4}', omitted: true, changed: false }, "members follow code units and absent members leave the identity unchanged");

    function refusal(task: () => unknown): unknown {
      try {
        task();
        return null;
      } catch (error) {
        return error;
      }
    }
    const engineRefusal: unknown = refusal((): string =>
      AutoMovieGeometryCanonicalJson.canonicalize(new Date(0)),
    );
    assert.deepEqual([
        engineRefusal instanceof AutoMovieGeometryCanonicalJsonError,
        engineRefusal instanceof AutoMovieGeometryCanonicalJsonError
          ? engineRefusal.category
          : null,
        new TypeError("unrelated") instanceof AutoMovieGeometryCanonicalJsonError,
      ], [true, "non-plain-container", false], "container refusals preserve their domain error categories");
  });

  test("canonicalizes typed arrays, array holes, and refuses bigint, accessors, and lone surrogates while text digest replaces lone surrogates with U+FFFD", (): void => {
    const nodeDigest = (text: string): `sha256:${string}` =>
      `sha256:${createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")}`;

    // Typed array direct serialization (including non-finite Float32Array entries -> null).
    assert.equal(
      AutoMovieGeometryCanonicalJson.canonicalize({
        f: new Float32Array([1, -0, Number.NaN, Infinity, -2.5]),
        u16: new Uint16Array([0, 65535]),
        u32: new Uint32Array([1, 4294967295]),
      }),
      '{"f":[1,0,null,null,-2.5],"u16":[0,65535],"u32":[1,4294967295]}',
    );

    // Sparse array holes canonicalize as null without reading prototype properties.
    const sparse: unknown[] = new Array(3);
    sparse[0] = 1;
    sparse[2] = 2;
    assert.equal(AutoMovieGeometryCanonicalJson.canonicalize(sparse), "[1,null,2]");

    const refusalCategory = (task: () => unknown): string | null => {
      try {
        task();
        return null;
      } catch (error) {
        return error instanceof AutoMovieGeometryCanonicalJsonError ? error.category : null;
      }
    };
    assert.equal(refusalCategory(() => AutoMovieGeometryCanonicalJson.canonicalize(1n)), "unsupported-value");
    assert.equal(refusalCategory(() => AutoMovieGeometryCanonicalJson.canonicalize(undefined)), "unsupported-value");

    const objWithGetter: Record<string, unknown> = {};
    Object.defineProperty(objWithGetter, "x", { enumerable: true, get: () => 1 });
    assert.equal(refusalCategory(() => AutoMovieGeometryCanonicalJson.canonicalize(objWithGetter)), "accessor-property");

    const arrWithGetter: unknown[] = [1];
    Object.defineProperty(arrWithGetter, 0, { enumerable: true, get: () => 1 });
    assert.equal(refusalCategory(() => AutoMovieGeometryCanonicalJson.canonicalize(arrWithGetter)), "accessor-property");

    assert.equal(refusalCategory(() => AutoMovieGeometryCanonicalJson.canonicalize("\uD800")), "invalid-unicode");
    assert.equal(refusalCategory(() => AutoMovieGeometryCanonicalJson.canonicalize({ ["\uDC00"]: 1 })), "invalid-unicode");

    // TextDigest encodes lone surrogates as U+FFFD and surrogate pairs identically to node:crypto UTF-8.
    for (const sample of ["\uD800", "\uDC00", "a\uD800b\uDC00c", "\uD83D\uDE00\uD800"]) {
      assert.equal(AutoMovieGeometryTextDigest.sha256(sample), nodeDigest(sample));
    }
  });
});
