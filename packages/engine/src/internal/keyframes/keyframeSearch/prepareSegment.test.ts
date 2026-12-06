import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSegment } from "./prepareSegment";

describe("prepareSegment", () => {
  for (const exactKey of ["previous", "next"] as const)
    test(`keeps the ${exactKey} owner at exact keys during repeated and out-of-order reads`, () => {
      for (const length of [63, 96]) {
        const keys = Array.from(
          { length },
          (_, i): number => (i * (i + 3)) / 8,
        );
        const read = prepareSegment(length, (i) => keys[i]!, exactKey);
        const complete = keys.flatMap((key) => [key - 0.0625, key, key + 0.0625]);
        const misplaced = [
          keys[31]!,
          keys[32]!,
          keys[32]! + 0.125,
          keys[31]!,
          keys[length - 1]! + 2,
          keys[0]! - 2,
          keys[32]!,
          keys[33]!,
          keys[32]! - 0.125,
          keys[32]! - 0.125,
        ];
        for (const time of [...complete, ...complete.slice().reverse(), ...misplaced]) {
          // A linear oracle picks the first upper key that owns this instant.
          const upper = keys.findIndex(
            (key, index) =>
              index > 0 && (time < key || (time === key && exactKey === "previous")),
          );
          const expected = upper === -1 ? length - 2 : upper - 1;
          assert.equal(read(time), expected, `${length} keys, at ${time}`);
        }
      }
    });
  test("bounds key fetches logarithmically even across arbitrary seeks", () => {
    const length = 256;
    let keyReads = 0;
    const read = prepareSegment(
      length,
      (index): number => {
        ++keyReads;
        return 4 * index;
      },
      "next",
    );
    const limit = Math.ceil(Math.log2(length - 1));
    for (const [time, slot] of [[1000, 250], [148, 37], [1020, 254], [-1, 0], [148.5, 37]] as const) {
      keyReads = 0;
      assert.equal(read(time), slot);
      assert.ok(keyReads <= limit, `seek at ${time} fetched ${keyReads} keys`);
    }
  });
});
