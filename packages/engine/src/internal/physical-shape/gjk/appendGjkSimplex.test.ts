import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { appendGjkSimplex } from "./appendGjkSimplex";
import { createGjkSimplex } from "./createGjkSimplex";
import type { IGjkProofPair } from "./IGjkProofPair";

describe("appendGjkSimplex", () => {
  it("packs each point after the last, with its source", () => {
    const simplex = createGjkSimplex();
    const source = { x: 9, y: 9, z: 9 };
    appendGjkSimplex(simplex, 1, 2, 3, undefined);
    appendGjkSimplex(simplex, 4, 5, 6, source);
    assert.equal(simplex.count, 2);
    assert.deepEqual([...simplex.points.subarray(0, 6)], [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(simplex.sources, [undefined, source]);
  });

  it("records a proof pair in the slot of its point", () => {
    const simplex = createGjkSimplex(true);
    const pair = {} as IGjkProofPair;
    appendGjkSimplex(simplex, 0, 0, 0, undefined);
    appendGjkSimplex(simplex, 1, 0, 0, undefined, pair);
    assert.equal(simplex.proof!.pairs[1], pair);
    assert.equal(simplex.proof!.pairs[0], undefined);
  });
});
