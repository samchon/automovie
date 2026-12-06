import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { ON } from "./crutchStairsFlightLevel-operations/ON";
import { crutchStairsFlightLevel } from "./crutchStairsFlightLevel";
import { crutchStairsFlightResolve } from "./crutchStairsFlightResolve";

describe("crutchStairsFlightLevel", () => {
  test("places level 0 at the origin and tread k at ON of its tread depth with signed riser height", () => {
    const up = crutchStairsFlightResolve(
      { left: "crutchL", right: "crutchR", count: 3, riser: 0.18, tread: 0.3, start: 0.12, direction: "up" },
      0.9,
      0.26,
    );
    assert.deepEqual(crutchStairsFlightLevel(up, 0), { x: 0, y: 0, z: 0 });

    const second = crutchStairsFlightLevel(up, 2);
    assert.equal(second.x, 0);
    assert.ok(nclose(second.y, 0.36, 1e-12));
    assert.ok(nclose(second.z, 0.12 + (1 + ON) * 0.3, 1e-12));

    const down = crutchStairsFlightResolve(
      { left: "crutchL", right: "crutchR", count: 2, riser: 0.16, tread: 0.28, start: 0.1, direction: "down" },
      0.9,
      0.26,
    );
    assert.ok(nclose(crutchStairsFlightLevel(down, 2).y, -0.32, 1e-12));
  });
});
