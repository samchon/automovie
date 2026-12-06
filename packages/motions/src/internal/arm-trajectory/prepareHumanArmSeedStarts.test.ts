import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmSeedStarts } from "./prepareHumanArmSeedStarts";

describe("prepareHumanArmSeedStarts", () => {
  // Two arms' coordinates for each source.
  const given: number[][] = [
    [1, 2, 3],
    [4, 5, 6],
  ];
  const guesses: number[][] = [
    [7, 8, 9],
    [10, 11, 12],
  ];
  const rest: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
  ];

  test("tries the given configuration, then the goal arms, then the rest", () => {
    assert.deepEqual(prepareHumanArmSeedStarts(guesses, rest)(given), [given, guesses, rest]);
    assert.deepEqual(prepareHumanArmSeedStarts(undefined, rest)(given), [given, rest]);
    assert.deepEqual(prepareHumanArmSeedStarts(guesses, rest)(undefined), [guesses, rest]);
    assert.deepEqual(prepareHumanArmSeedStarts(undefined, rest)(undefined), [rest]);
  });

  test("gives fresh copies on every read", () => {
    const starts = prepareHumanArmSeedStarts(guesses, rest);
    const first: number[][][] = starts(given);
    for (const start of first) start[0]![0] = -1;
    // No source and no later read sees the writes.
    assert.deepEqual([given[0], guesses[0], rest[0]], [[1, 2, 3], [7, 8, 9], [0, 0, 0]]);
    assert.deepEqual(starts(given), [given, guesses, rest]);
  });
});
