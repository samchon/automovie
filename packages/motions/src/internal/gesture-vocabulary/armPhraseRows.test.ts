import { assert, describe, it } from "../../../../../test/src/support/unit";
import { waveHand } from "./waveHand";

describe("arm phrase rows", () => {
  it("fixes the wave's motion and keeps the performer's choice of hand", () => {
    assert.deepEqual(
      waveHand.resolve?.({
        side: "left",
        phrase: "visit",
        target: { kind: "self", region: "hipRight" },
        count: 99,
      }),
      {
        side: "left",
        phrase: "oscillate",
        target: { kind: "self", region: "shoulderRight" },
        mirror: true,
        offset: { out: 0.25, up: 0.55, forward: 0.15 },
        swing: { out: 0.1, up: 0, forward: 0 },
        count: 3,
        facing: { fingers: "up", palm: "forward" },
      },
    );
  });
});
