import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { neighboursSiegeClearance } from "./neighboursSiegeClearance";

test("adds each angle's binary64 neighbours that stay inside the domain", (): void => {
  const angles: readonly number[] = neighboursSiegeClearance(new Set([0, 10]), 0, 10);
  assert.deepEqual(
    [...angles].sort((a, b) => a - b),
    [0, Number.MIN_VALUE, 10 - 2 ** -49, 10],
  );
});

test("keeps both neighbours of an interior angle and leaves its input set alone", (): void => {
  const input: Set<number> = new Set([1]);
  const angles: readonly number[] = neighboursSiegeClearance(input, 0, 2);
  assert.deepEqual([...angles].sort((a, b) => a - b), [1 - 2 ** -53, 1, 1 + 2 ** -52]);
  assert.deepEqual([...input], [1]);
});
