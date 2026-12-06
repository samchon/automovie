import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { seated } from "./seated";

describe("seated", () => {
  const place = { region: "sternum", offset: { out: 0, up: 0, forward: 0 } } as const;
  function key(holds: IAutoMovieMotionHumanBearing.ICoupleKey["holds"]): IAutoMovieMotionHumanBearing.ICoupleKey {
    return { turn: 0, pitch: 0, legs: [0, 0, 0], clings: [null, null], holds };
  }

  test("seats each hand whose grip locks under a region, left before right", () => {
    assert.deepEqual(
      seated(key([
        { grips: { type: "own", region: "wristRight", at: "thighInnerLeft" }, place },
        { grips: { type: "bearer", role: "second", region: "wristLeft", at: "thighInnerRight" }, place },
      ])),
      [
        { hand: "left", at: "thighInnerLeft" },
        { hand: "right", at: "thighInnerRight" },
      ],
    );
  });

  test("seats no empty hand, borne grip or unplaced clasp", () => {
    assert.deepEqual(seated(key([null, null])), []);
    assert.deepEqual(
      seated(key([
        { grips: { type: "borne", region: "kneeLeft" }, place },
        { grips: { type: "own", region: "wristLeft" }, place },
      ])),
      [],
    );
    assert.deepEqual(
      seated(key([null, { grips: { type: "own", region: "wristLeft", at: "seat" }, place }])),
      [{ hand: "right", at: "seat" }],
    );
  });
});
