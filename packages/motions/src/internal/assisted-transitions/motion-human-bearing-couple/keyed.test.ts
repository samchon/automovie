import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { keyed } from "./keyed";
import { row } from "./row";

describe("keyed", () => {
  const place = { region: "palmLeft", offset: { out: 0, up: 0, forward: 0 } } as const;
  const base: IAutoMovieMotionHumanBearing.ICoupleKey = { turn: 0, pitch: 0, legs: [0, 0, 0], clings: [null, null], holds: [null, null] };

  test("keys a borne hold with its grips first and the nearer rows after", () => {
    const key: IAutoMovieMotionHumanBearing.ICoupleKey = {
      ...base,
      rests: "seat",
      on: "sternum",
      holds: [{ grips: { type: "borne", region: "kneeLeft" }, place }, { grips: { type: "bearer", role: "second", region: "wristLeft" }, place }],
      nearer: [["thighInnerLeft", null]],
      ground: true,
    };
    assert.deepEqual(keyed(key, 90), {
      row: row(key),
      grips: [["kneeLeft", null], ["thighInnerLeft", null]],
      ground: true,
    });
  });

  test("seats locked hands at the elbow, on the hands when no rest is named", () => {
    const holds: IAutoMovieMotionHumanBearing.ICoupleKey["holds"] = [
      { grips: { type: "own", region: "wristRight", at: "thighInnerLeft" }, place },
      null,
    ];
    const onHands = keyed({ ...base, holds }, 100);
    assert.deepEqual(onHands.seats, [{ hand: "left", at: "thighInnerLeft" }]);
    assert.equal(onHands.elbow, 100);
    assert.equal(onHands.onHands, true);
    assert.equal(onHands.ground, false);
    assert.equal(keyed({ ...base, rests: "seat", holds }, 100).onHands, false);
  });
});
