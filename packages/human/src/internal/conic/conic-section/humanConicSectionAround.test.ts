import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionAround } from "./humanConicSectionAround";

describe("humanConicSectionAround", () => {
  const qualifying = (set: number[]) => (j: number): boolean => set.includes(j);

  test("finds the first qualifying anchor from the start in either direction, wrapping the ring", () => {
    assert.equal(humanConicSectionAround(1, 6, 1, qualifying([4]), "t"), 4);
    assert.equal(humanConicSectionAround(5, 6, 1, qualifying([2]), "t"), 2);
    assert.equal(humanConicSectionAround(1, 6, -1, qualifying([4]), "t"), 4);
    assert.equal(humanConicSectionAround(3, 6, -1, qualifying([1, 2]), "t"), 2);
  });

  test("returns the start itself when it qualifies", () => {
    assert.equal(humanConicSectionAround(3, 6, 1, qualifying([3]), "t"), 3);
  });

  test("reads every anchor once and refuses a ring none of whose anchors qualifies", () => {
    const read: number[] = [];
    assert.throws(
      () =>
        humanConicSectionAround(2, 5, -1, (j: number): boolean => (read.push(j), false), "owner"),
      /owner: no anchor of the ring of 5 qualifies/,
    );
    assert.deepEqual(read, [2, 1, 0, 4, 3]);
  });
});
