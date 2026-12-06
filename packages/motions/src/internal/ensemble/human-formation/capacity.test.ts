import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { capacity } from "./capacity";

describe("capacity", () => {
  const spacing = { lateral: 1, depth: 1 };

  test("seats ranks times files in a line or a column", () => {
    assert.equal(capacity({ kind: "line", ranks: 3, files: 4, spacing }), 12);
    assert.equal(capacity({ kind: "column", ranks: 5, files: 2, spacing }), 10);
  });

  test("seats 1 + 3 + 5 + … rows in a wedge, the square of its depth", () => {
    for (const depth of [1, 2, 4]) {
      let rows: number = 0;
      for (let row = 0; row < depth; row++) rows += 2 * row + 1;
      assert.equal(capacity({ kind: "wedge", depth, spacing }), rows);
    }
  });

  test("seats any number on an arc or in a scatter", () => {
    assert.equal(capacity({ kind: "arc", radius: 3, arcDegrees: 120 }), Infinity);
    assert.equal(capacity({ kind: "scatter", radius: 3, seed: 7 }), Infinity);
  });
});
