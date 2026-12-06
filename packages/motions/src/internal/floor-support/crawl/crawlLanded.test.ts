import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { crawlLanded } from "./crawlLanded";

describe("crawlLanded", () => {
  test("averages the supports' centres at the cycle's first landing", () => {
    const read: number[] = [];
    const centre = (at: number) => (j: number): number => {
      read.push(j);
      return at + 10 * j;
    };
    assert.equal(crawlLanded([centre(0.2), centre(0.4), centre(0.9)]), 0.5);
    // Each centre is read once, at the first landing.
    assert.deepEqual(read, [0, 0, 0]);
  });
});
