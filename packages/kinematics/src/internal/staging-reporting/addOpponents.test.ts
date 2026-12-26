import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { addOpponents } from "./addOpponents";

// A slide called motor.turn and the turn axis of a multi-axis motor can
// share the same printed part and numerical limit. Their units differ.
for (const reverse of [false, true])
  test(`opponents keep distinct quantities at the same printed part (reversed ${reverse})`, (): void => {
    const turn: IAutoMovieStagingOpponentLimit = {
      type: "limit", body: "machine", part: "motor.turn", field: "range", limit: { value: 1, unit: "deg" },
    };
    const slide: IAutoMovieStagingOpponentLimit = { ...turn, limit: { value: 1, unit: "m" } };
    const first = reverse ? slide : turn;
    const other = reverse ? turn : slide;
    const duplicate = { ...first, limit: { ...first.limit } };
    const shifted = { ...first, limit: { ...first.limit, value: 2 } };
    assert.deepEqual(addOpponents([first], [duplicate, shifted]), [first, shifted]);
    assert.deepEqual(addOpponents([first], [other, duplicate, shifted, other]), [first, other, shifted]);
  });
