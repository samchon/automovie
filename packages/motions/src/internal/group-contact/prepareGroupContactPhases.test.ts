import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanGroupContactWindow } from "./IHumanGroupContactWindow";
import { NO_EDGES } from "./NO_EDGES";
import { prepareGroupContactPhases } from "./prepareGroupContactPhases";

function window(index: number, start: number, end: number): IHumanGroupContactWindow {
  return { index, start, end };
}

describe("prepareGroupContactPhases", () => {
  test("reads no link for a pair without links", () => {
    assert.equal(prepareGroupContactPhases([])(0, 1), NO_EDGES);
  });

  test("reads a single link only for phases inside its window", () => {
    const only: IHumanGroupContactWindow[] = [window(0, 1, 3)];
    const active = prepareGroupContactPhases(only);
    assert.equal(active(1, 2), only);
    assert.equal(active(2, 3), only);
    assert.equal(active(0, 1), NO_EDGES);
    assert.equal(active(3, 4), NO_EDGES);
  });

  test("opens and closes links at the phase boundaries, in declaration order", () => {
    // Declared out of time order: the later-opening link is declared first.
    const links: IHumanGroupContactWindow[] = [
      window(0, 2, 4),
      window(1, 0, 3),
      window(2, 0, 2),
    ];
    const active = prepareGroupContactPhases(links);
    // Successive phases of the boundaries 0, 2, 3, 4.
    assert.deepEqual(active(0, 2).map(({ index }) => index), [1, 2]);
    assert.deepEqual(active(2, 3).map(({ index }) => index), [0, 1]);
    assert.deepEqual(active(3, 4).map(({ index }) => index), [0]);
    assert.deepEqual(active(4, 5).map(({ index }) => index), []);
  });
});
