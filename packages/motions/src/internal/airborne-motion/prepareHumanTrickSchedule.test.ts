import { assert, describe, it } from "../../../../../test/src/support/unit";
import { prepareHumanTrickSchedule } from "./prepareHumanTrickSchedule";

describe("trick ride schedule", () => {
  it("emits each cue at transfer completion and holds until the next figure", () => {
    const schedule = prepareHumanTrickSchedule([
      { kind: "hippodrome", transfer: 2, hold: 1 },
      { kind: "seat", transfer: 4, hold: 0.5 },
    ]);
    assert.deepEqual(schedule.starts, [0, 3]);
    assert.equal(schedule.duration, 7.5);
    assert.deepEqual(schedule.events, [
      { name: "hippodrome:0", time: 2 },
      { name: "seat:1", time: 7 },
    ]);
    assert.deepEqual(schedule.at(1), { index: 0, ratio: 0.5 });
    assert.deepEqual(schedule.at(2.75), { index: 0, ratio: 1 });
    assert.deepEqual(schedule.at(3), { index: 1, ratio: 0 });
    assert.deepEqual(schedule.at(9), { index: 1, ratio: 1 });
  });

  it("refuses a sequence that leaves the rider out of the seat", () => {
    assert.throws(
      () => prepareHumanTrickSchedule([
        { kind: "hippodrome", transfer: 2, hold: 1 },
      ]),
      { kind: "parameter", axis: "figures", value: ["hippodrome"] },
    );
  });
});
