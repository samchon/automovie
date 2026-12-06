import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { unionArcs } from "./unionArcs";

describe("unionArcs", () => {
  test("merges touching and wrapped arcs and repeats them on adjacent turns", () => {
    assert.deepEqual(unionArcs([{ from: 350, to: 370 }, { from: 10, to: 20 }]), [
      { from: -350, to: -340 },
      { from: -10, to: 20 },
      { from: 350, to: 380 },
      { from: 710, to: 730 },
    ]);
  });

  test("recognizes a covered turn", () => {
    assert.equal(unionArcs([{ from: 0, to: 200 }, { from: 190, to: 370 }]), "all");
  });

  test("treats an arc wider than the spacing of representable degrees as the whole turn", () => {
    const lifted: number = 2 ** 62 - 3 * 512;
    assert.equal(unionArcs([{ from: lifted, to: lifted + 512 }]), "all");
  });
});
