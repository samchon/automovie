import { assert } from "../../../../test/src/support/unit";
import { AutoMovieEngineRandom } from "../index";

export function test_random_reference_vectors(): void {
  // Random123's Philox4x32-10 known-answer vectors.
  function hex(words: number[]): string[] {
    return words.map((word: number): string => word.toString(16).padStart(8, "0"));
  }
  assert.deepEqual(
    hex(AutoMovieEngineRandom.philox4x32([0, 0, 0, 0], [0, 0])),
    ["6627e8d5", "e169c58d", "bc57ac4c", "9b00dbd8"],
    "Philox4x32-10 zero vector",
  );
  assert.deepEqual(
    hex(
      AutoMovieEngineRandom.philox4x32(
        [0xffffffff, 0xffffffff, 0xffffffff, 0xffffffff],
        [0xffffffff, 0xffffffff],
      ),
    ),
    ["408f276d", "41c83b0e", "a20bc7c6", "6d5451fd"],
    "Philox4x32-10 all-ones vector",
  );
  assert.deepEqual(
    hex(
      AutoMovieEngineRandom.philox4x32(
        [0x243f6a88, 0x85a308d3, 0x13198a2e, 0x03707344],
        [0xa4093822, 0x299f31d0],
      ),
    ),
    ["d16cfe09", "94fdcceb", "5001e420", "24126ea1"],
    "Philox4x32-10 pi vector",
  );

  const encoder: TextEncoder = new TextEncoder();
  assert.deepEqual(
    ["", "a", "foobar"].map((text: string): string =>
      AutoMovieEngineRandom.hashFnv1a64(encoder.encode(text)),
    ),
    ["cbf29ce484222325", "af63dc4c8601ec8c", "85944171f73967e8"],
    "FNV-1a 64 reference hashes",
  );

  const random: ReturnType<typeof AutoMovieEngineRandom.createRandom> =
    AutoMovieEngineRandom.createRandom(
      AutoMovieEngineRandom.deriveSeed("film", "noise"),
    );
  const indices: readonly number[] = [0, 1, 2, 3, 4, 2 ** 32, 2 ** 40];
  const forward: number[] = indices.map(random.float);
  const backward: number[] = [...indices].reverse().map(random.float).reverse();
  assert.deepEqual(backward, forward, "order-free values");
  assert.ok(
    forward.every((value: number): boolean => value >= 0 && value < 1) &&
      new Set(forward).size === forward.length,
    "unit interval",
  );

  assert.equal(
    new Set([
      AutoMovieEngineRandom.deriveSeed("film", "ab", "c"),
      AutoMovieEngineRandom.deriveSeed("film", "a", "bc"),
      AutoMovieEngineRandom.deriveSeed("film", "a", "b"),
      AutoMovieEngineRandom.deriveSeed("other", "a", "b"),
    ]).size,
    4,
    "id boundaries and every id matter",
  );
  const left: ReturnType<typeof random.stream> = random.stream("left");
  const right: ReturnType<typeof random.stream> = random.stream("right");
  assert.notEqual(left.uint32(0), right.uint32(0), "keyed streams differ");
  assert.equal(left.seed, random.stream("left").seed, "child seed repeats");
  assert.equal(
    left.uint32(7),
    random.stream("left").uint32(7),
    "child value repeats",
  );
}
