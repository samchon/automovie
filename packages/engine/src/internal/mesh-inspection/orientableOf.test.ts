import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IPieceTally } from "./IPieceTally";
import { orientableOf } from "./orientableOf";

const tally = (
  edges: { uses: number[]; forward: boolean[] }[],
): IPieceTally => ({
  firstTriangle: 0,
  triangles: [],
  vertices: new Map(),
  edges: edges.map((edge, at: number) => ({ low: at, high: at + 1, ...edge })),
  fanless: false,
});

describe("orientableOf", () => {
  test("accepts a strip whose shared edges are traversed oppositely and a flip that repairs one alike edge", () => {
    assert.equal(orientableOf(tally([{ uses: [0, 1], forward: [true, false] }, { uses: [1, 2], forward: [false, true] }])), true);
    assert.equal(orientableOf(tally([{ uses: [0, 1], forward: [true, true] }, { uses: [1, 2], forward: [true, false] }])), true);
  });

  test("refuses a closed ring with an odd number of alike edges, as on a Moebius band", () => {
    assert.equal(
      orientableOf(tally([
        { uses: [0, 1], forward: [true, false] },
        { uses: [1, 2], forward: [true, false] },
        { uses: [2, 0], forward: [true, true] },
      ])),
      false,
    );
    // Two alike edges on the same ring flip back consistently.
    assert.equal(
      orientableOf(tally([
        { uses: [0, 1], forward: [true, true] },
        { uses: [1, 2], forward: [true, true] },
        { uses: [2, 0], forward: [true, false] },
      ])),
      true,
    );
  });

  test("ignores boundary and nonmanifold edges", () => {
    assert.equal(
      orientableOf(tally([
        { uses: [0], forward: [true] },
        { uses: [0, 1, 2], forward: [true, true, true] },
      ])),
      true,
    );
  });
});
