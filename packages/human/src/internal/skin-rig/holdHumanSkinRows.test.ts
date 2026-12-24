import assert from "node:assert/strict";
import { test } from "vitest";

import { holdHumanSkinRows } from "./holdHumanSkinRows";

test("the lining stays on the head, a nail is a plate, and one seam copy decides for all", (): void => {
  const { held, plates } = holdHumanSkinRows({
    owners: ["trunk", "mouth.sac", "finger.left.thumb.nail", "toe.right.4.nail"],
    // Vertices 4 and 5 belong to the trunk and are the first copies of a lining's and a nail's.
    coordinates: [0, 1, 2, 3, 0, 0, 1, 2].flatMap((owner: number): number[] => [owner, 0, 0]),
    coincident: Int32Array.of(0, 1, 2, 3, 4, 5, 4, 5),
    head: 7,
  });
  assert.deepEqual([...held], [[1, 7], [4, 7]]);
  assert.deepEqual(Array.from(plates), [-1, -1, 2, 3, -1, 2, -1, 2]);
});
