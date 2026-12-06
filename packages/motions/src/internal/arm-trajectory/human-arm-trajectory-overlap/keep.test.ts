import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { keep } from "./keep";

describe("keep", () => {
  test("appends a shape's first pair and records its slot", () => {
    const out: string[] = ["a"];
    const row: number[] = [-1, -1];
    keep(out, row, 1, "b");
    assert.deepStrictEqual([out, row], [["a", "b"], [-1, 1]]);
  });

  test("replaces a shape's pair in its recorded slot", () => {
    const out: string[] = ["a", "b"];
    const row: number[] = [0, 1];
    keep(out, row, 0, "c");
    assert.deepStrictEqual([out, row], [["c", "b"], [0, 1]]);
  });
});
