import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { createGjkSimplex } from "./createGjkSimplex";

describe("createGjkSimplex", () => {
  it("opens an empty simplex with proof storage only when certifying", () => {
    assert.equal(createGjkSimplex().count, 0);
    assert.equal(createGjkSimplex().proof, undefined);
    assert.notEqual(createGjkSimplex(true).proof, undefined);
  });

  it("gives each simplex its own storage", () => {
    const a = createGjkSimplex(true);
    const b = createGjkSimplex(true);
    a.points[0] = 1;
    a.proof!.weights[0] = 1;
    assert.equal(b.points[0], 0);
    assert.equal(b.proof!.weights[0], 0);
  });
});
