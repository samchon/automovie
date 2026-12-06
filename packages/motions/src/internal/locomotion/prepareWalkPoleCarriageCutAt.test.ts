import type { IAutoMovieMotionEvent } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareWalkPoleCarriageCutAt } from "./prepareWalkPoleCarriageCutAt";

const EVENTS: readonly IAutoMovieMotionEvent[] = [
  { name: "lift", time: 1 },
  { name: "plant", time: 2.5 },
];

test("reads a cut's share of the walk", () => {
  assert.equal(prepareWalkPoleCarriageCutAt({ ratio: 0.25 }, EVENTS, 4), 1);
});

test("reads a cut at the walk's own event, or none at an event it lacks", () => {
  assert.equal(prepareWalkPoleCarriageCutAt({ event: "plant" }, EVENTS, 4), 2.5);
  assert.equal(prepareWalkPoleCarriageCutAt({ event: "jump" }, EVENTS, 4), undefined);
});
