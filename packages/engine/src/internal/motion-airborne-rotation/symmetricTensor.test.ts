import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { symmetricTensor } from "./symmetricTensor";

describe("symmetricTensor", (): void => {
  test("unpacks diagonal then xy, xz, yz into a symmetric matrix", (): void => {
    const packed: readonly number[] = [1, 2, 3, 4, 5, 6];
    assert.deepEqual(symmetricTensor((i: number): number => packed[i]!), [
      [1, 4, 5],
      [4, 2, 6],
      [5, 6, 3],
    ]);
  });
});
