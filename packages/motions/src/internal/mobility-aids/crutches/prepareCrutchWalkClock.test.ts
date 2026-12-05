import { assert, describe, it } from "../../../../../../test/src/support/unit";
import { prepareCrutchWalkClock } from "./prepareCrutchWalkClock";

describe("crutch walk clock", () => {
  it("keeps opening stance, crutch plant and foot landing in authored order", () => {
    const clock = prepareCrutchWalkClock({
      left: "left-crutch",
      right: "right-crutch",
      stations: [
        { x: 0, z: 0.3, duration: 3 },
        { x: 0.1, z: 1, duration: 6 },
      ],
    });
    assert.deepEqual(clock, {
      ready: 0.75,
      stations: [
        { lift: 0.75, plant: 1.75, land: 3.75 },
        { lift: 3.75, plant: 5.75, land: 9.75 },
      ],
    });
  });

  it("reports the first authored station whose duration is zero", () => {
    assert.throws(
      () => prepareCrutchWalkClock({
        left: "left-crutch",
        right: "right-crutch",
        stations: [
          { x: 0, z: 0.3, duration: 3 },
          { x: 0.1, z: 1, duration: 0 },
          { x: 0.2, z: 2, duration: -1 },
        ],
      }),
      { kind: "affordance", axis: "stations", value: 1 },
    );
  });
});
