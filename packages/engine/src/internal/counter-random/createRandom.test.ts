import type { IAutoMovieRandom } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRandom } from "./createRandom";
import { deriveSeed } from "./deriveSeed";
import { philox4x32 } from "./philox4x32";

describe("createRandom", (): void => {
  test("keys Philox with the seed's low then high word and counts by index", (): void => {
    const random: IAutoMovieRandom = createRandom("0123456789ABCDEF");
    assert.equal(random.seed, "0123456789abcdef");
    const index: number = 2 ** 32 + 7;
    assert.deepEqual(random.block(index), philox4x32([7, 1, 0, 0], [0x89abcdef, 0x01234567]));
    assert.equal(random.uint32(index), random.block(index)[0]);
  });

  test("float joins 27 and 26 high bits into [0, 1)", (): void => {
    const random: IAutoMovieRandom = createRandom("0000000000000000");
    const [a, b] = random.block(3);
    assert.equal(random.float(3), ((a! >>> 5) * 2 ** 26 + (b! >>> 6)) / 2 ** 53);
    for (let i: number = 0; i < 64; ++i) {
      const value: number = random.float(i);
      assert.ok(value >= 0 && value < 1);
    }
  });

  test("a child stream derives from the lowercase seed and ordered IDs", (): void => {
    assert.equal(
      createRandom("ABCDEF0123456789").stream("a", "b").seed,
      deriveSeed("abcdef0123456789", "a", "b"),
    );
  });
});
