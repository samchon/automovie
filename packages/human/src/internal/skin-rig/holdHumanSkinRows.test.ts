import assert from "node:assert/strict";
import { test } from "vitest";

import { holdHumanSkinRows } from "./holdHumanSkinRows";

test("the hollows of the skull stay on the head and each nail is a plate", (): void => {
  const { held, plates } = holdHumanSkinRows({
    owners: ["trunk", "mouth.sac", "finger.left.thumb.nail", "toe.right.4.nail", "eye.pocket"],
    coordinates: [0, 1, 2, 3, 0, 2, 4].flatMap((owner: number): number[] => [owner, 0, 0]),
    head: 7,
  });
  assert.deepEqual([...held], [[1, 7], [6, 7]]);
  assert.deepEqual(Array.from(plates), [-1, -1, 2, 3, -1, 2, -1]);
});
