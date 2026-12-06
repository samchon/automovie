import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFold } from "./prepareFold";

describe("prepareFold", () => {
  test("adds the driven column to its driver by the ratio and zeroes the driven column", () => {
    const fold = prepareFold({ couplings: [{ driver: 0, driven: 2, ratio: 0.5 }] });
    const folded = fold([
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 4 },
    ]);
    assert.deepEqual(folded, [
      { x: 1, y: 0, z: 2 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 0 },
    ]);
  });

  test("keeps the couplings read when prepared", () => {
    const coupling = { driver: 1, driven: 0, ratio: 2 };
    const fold = prepareFold({ couplings: [coupling] });
    coupling.ratio = 100;
    assert.deepEqual(fold([{ x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: 0 }])[1], { x: 2, y: 2, z: 2 });
  });

  test("returns the columns unchanged without couplings", () => {
    const columns = [{ x: 1, y: 2, z: 3 }];
    assert.equal(prepareFold({})(columns), columns);
    assert.deepEqual(columns, [{ x: 1, y: 2, z: 3 }]);
  });
});
