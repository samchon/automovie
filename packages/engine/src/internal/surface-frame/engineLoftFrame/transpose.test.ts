import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { transpose } from "./transpose";

test("swaps rows and columns and undoes itself", () => {
  const m: number[][] = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ];
  assert.deepEqual(transpose(m), [
    [1, 4, 7],
    [2, 5, 8],
    [3, 6, 9],
  ]);
  assert.deepEqual(transpose(transpose(m)), m);
});
