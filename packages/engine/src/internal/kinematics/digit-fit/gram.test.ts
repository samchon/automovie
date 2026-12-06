import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { gram } from "./gram";

describe("gram", () => {
  test("is JᵀJ over the selected columns", () => {
    const J = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    // Columns 0 and 2: (1, 4) and (3, 6).
    assert.deepEqual(gram(J, [0, 2]), [
      [17, 27],
      [27, 45],
    ]);
  });
});
