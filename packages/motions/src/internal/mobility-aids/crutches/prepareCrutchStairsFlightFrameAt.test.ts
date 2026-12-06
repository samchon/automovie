import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import { crutchStairsFlightLevel } from "./crutchStairsFlightLevel";
import { crutchStairsFlightResolve } from "./crutchStairsFlightResolve";
import { prepareCrutchStairsFlightFrameAt } from "./prepareCrutchStairsFlightFrameAt";

describe("prepareCrutchStairsFlightFrameAt", () => {
  const start = {
    position: { x: 0.25, y: 0, z: 0.1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("holds entry and landed tread frames around each move and clears the nosing mid-swing", () => {
    const up = crutchStairsFlightResolve(
      { left: "crutchL", right: "crutchR", count: 1, riser: 0.18, tread: 0.3, start: 0.12, duration: 2.0, direction: "up" },
      0.9,
      0.26,
    );
    // Move 0 runs over [1.5, 2.5]
    const frameAt = prepareCrutchStairsFlightFrameAt(up, start);
    assert.ok(vclose(frameAt(0).position, start.position, 1e-12));

    const mid = frameAt(2.0);
    const landedOffset = crutchStairsFlightLevel(up, 1);
    const landedExpected = {
      x: start.position.x,
      y: start.position.y + landedOffset.y,
      z: start.position.z + landedOffset.z,
    };
    assert.ok(mid.position.y > landedExpected.y + 0.01);
    assert.ok(vclose(frameAt(2.5).position, landedExpected, 1e-12));
    assert.ok(vclose(frameAt(3.0).position, landedExpected, 1e-12));
  });
});
