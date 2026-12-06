import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { stations } from "./stations";

describe("stations", () => {
  test("borrows a list rising by exactly the least step", () => {
    const values: readonly number[] = [-2, 0, 2];
    assert.strictEqual(stations("loft", values, 2), values);
  });

  test("refuses a nonpositive least step before reading the list", () => {
    assert.throws(() => stations("loft", [0, 1], 0), /^Error: loft: .*positive least step, not 0/);
    assert.throws(() => stations("loft", [0, 1], -1), /positive least step, not -1/);
  });

  test("refuses fewer than two stations", () => {
    assert.throws(() => stations("loft", [3], 1), /needs two stations, not 1/);
  });

  test("names the first layer that rises less than the least step", () => {
    assert.throws(
      () => stations("loft", [-2, 0, 2.5, 4], 2),
      /layer 3 stands 1\.5 mm over layer 2; stations must rise by at least 2 mm/,
    );
  });
});
