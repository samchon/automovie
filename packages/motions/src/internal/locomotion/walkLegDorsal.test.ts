import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkLegDorsal } from "./walkLegDorsal";

describe("walkLegDorsal", () => {
  test("gives a bearing foot the weight-bearing limit, however little it bears", () => {
    // 39 degrees: the weight-bearing lunge (Konor et al. 2012).
    for (const share of [1, 0.5, 1e-9]) assert.equal(walkLegDorsal(share), 39);
  });

  test("gives an unloaded foot the passive limit", () => {
    // 20 degrees: the AAOS passive norm.
    assert.equal(walkLegDorsal(0), 20);
  });
});
