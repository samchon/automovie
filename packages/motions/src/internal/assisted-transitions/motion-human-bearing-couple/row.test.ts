import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { row } from "./row";
import { SEAT_ON } from "./SEAT_ON";

describe("row", () => {
  const offset = { out: 0.1, up: 0.2, forward: 0.3 };
  const base: IAutoMovieMotionHumanBearing.ICoupleKey = { turn: 15, pitch: -5, legs: [80, 90, 10], clings: ["kneeLeft", null], holds: [null, null] };

  test("carries the key's pose and places each hold at its place", () => {
    assert.deepEqual(
      row({
        ...base,
        rests: "seat",
        on: "forearmLeft",
        straddles: true,
        arms: [[10, 20, 30], null],
        rise: 0.05,
        holds: [
          { grips: { type: "borne", region: "kneeLeft" }, place: { region: "palmLeft", offset }, fingers: { x: 0, y: 0, z: 1 }, shape: "flat" },
          null,
        ],
      }),
      {
        mine: "seat",
        theirs: "forearmLeft",
        turn: 15,
        pitch: -5,
        legs: [80, 90, 10],
        straddles: true,
        arms: [[10, 20, 30], null],
        clings: ["kneeLeft", null],
        holds: [{ region: "palmLeft", offset, fingers: { x: 0, y: 0, z: 1 }, shape: "flat" }, null],
        rise: 0.05,
      },
    );
  });

  test("rests a hand seat on its first lock against the default seat-on region", () => {
    const out = row({
      ...base,
      holds: [null, { grips: { type: "own", region: "wristLeft", at: "thighInnerRight" }, place: { region: "palmRight", offset } }],
    });
    assert.equal(out.mine, "thighInnerRight");
    assert.equal(out.theirs, SEAT_ON);
    assert.deepEqual(out.holds, [null, { region: "palmRight", offset }]);
  });

  test("rests on the seat with no lock and no named region", () => {
    assert.equal(row(base).mine, "seat");
  });
});
