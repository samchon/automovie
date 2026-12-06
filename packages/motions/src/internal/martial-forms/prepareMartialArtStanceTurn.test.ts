import { prepareMartialArtStanceTurn } from "./prepareMartialArtStanceTurn";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("scales the opening turn plus the recovering share by the open ratio", () => {
  const turn = prepareMartialArtStanceTurn({ turn: [30, -10] }, "right");
  assert.equal(turn(1, 0), 30);
  assert.equal(turn(1, 1), 20);
  assert.equal(turn(0.5, 0.5), 12.5);
  assert.equal(turn(0, 1), 0);
});

test("mirrors the turn for a left lead", () => {
  const right = prepareMartialArtStanceTurn({ turn: [30, -10] }, "right");
  const left = prepareMartialArtStanceTurn({ turn: [30, -10] }, "left");
  for (const [open, recover] of [[1, 0], [0.4, 0.7], [1, 1]] as const) assert.equal(left(open, recover), -right(open, recover));
});
