import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanGroupContactLink } from "./IHumanGroupContactLink";
import { indexGroupContactPairs } from "./indexGroupContactPairs";

interface ILink extends IHumanGroupContactLink {
  id: number;
}

function link(id: number, a: string, b: string): ILink {
  return { id, a: { subject: a }, b: { subject: b } };
}

describe("indexGroupContactPairs", () => {
  test("files each link under its unordered pair's lower slot, in declaration order", () => {
    const links: ILink[] = [
      link(0, "c", "a"),
      link(1, "a", "b"),
      link(2, "a", "c"),
      link(3, "b", "c"),
    ];
    const pairs = indexGroupContactPairs(["a", "b", "c"], links);
    assert.equal(pairs.length, 3);
    // a–c declared both ways lands in one list, in the order declared.
    assert.deepEqual(pairs[0]!.get(2)!.map(({ id }) => id), [0, 2]);
    assert.deepEqual(pairs[0]!.get(1)!.map(({ id }) => id), [1]);
    assert.deepEqual(pairs[1]!.get(2)!.map(({ id }) => id), [3]);
    // The higher slot never holds a pair.
    assert.equal(pairs[2]!.size, 0);
    assert.equal(pairs[1]!.has(0), false);
  });

  test("leaves an unlinked pair absent and keeps every link once", () => {
    const links: ILink[] = [link(0, "a", "b"), link(1, "c", "d")];
    const pairs = indexGroupContactPairs(["a", "b", "c", "d"], links);
    assert.equal(pairs[0]!.has(2), false);
    assert.equal(pairs[0]!.has(3), false);
    const filed: number = pairs.reduce(
      (sum, row) => sum + [...row.values()].reduce((count, list) => count + list.length, 0),
      0,
    );
    assert.equal(filed, links.length);
  });
});
