import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { crutchStairsFlightProfile } from "./crutchStairsFlightProfile";
import { crutchStairsFlightResolve } from "./crutchStairsFlightResolve";

describe("crutchStairsFlightProfile", () => {
  test("begins with the entry floor at -Infinity followed by cumulative nosing steps", () => {
    const climb = crutchStairsFlightResolve(
      { left: "crutchL", right: "crutchR", count: 2, riser: 0.15, tread: 0.3, start: 0.1, direction: "up" },
      0.9,
      0.26,
    );
    const profile = crutchStairsFlightProfile(climb, 0.5);
    assert.equal(profile.length, 3);
    assert.deepEqual(profile[0], { from: -Infinity, height: 0.5 });
    assert.ok(nclose(profile[1]!.from, 0.1, 1e-12));
    assert.ok(nclose(profile[1]!.height, 0.65, 1e-12));
    assert.ok(nclose(profile[2]!.from, 0.4, 1e-12));
    assert.ok(nclose(profile[2]!.height, 0.8, 1e-12));
  });
});
