import assert from "node:assert/strict";
import { test } from "vitest";

import { coupleHumanTrunkTapes } from "./coupleHumanTrunkTapes";

test("neck radius, base breadth and chest height move together under all three tapes", () => {
  // At the simultaneous solution the radius is 60 mm, half breadth
  // 76 mm and the chest two units above the root of the trunk.
  const read = (size: number, wide: number, place: number): coupleHumanTrunkTapes.IReading => ({
    block: {
      size, wide, slopes: [[5, 1], [1, 4]], depthRate: [0.4, 0.2],
      girth: 5 * (size - 60) + wide - 76 + 10 * (place - 2),
      base: size - 60 + 4 * (wide - 76) - 25 * (place - 2),
    },
    place, path: 0.2 * (size - 60) + 0.7 * (wide - 76) - 180 * (place - 2),
  });
  const current = read(60.3, 75, 1.9);
  const earlier = read(59, 78, 2.2);
  const endpoint = [0.6, 0.5] as const;
  const first = read(60.01, 75.98, 2);
  const initial = coupleHumanTrunkTapes({ ...first, place: 0, path: first.path + 3.6 },
    { slide: -0.9 }, endpoint, [-10, 10], 60)!;
  assert.ok(Math.abs(initial.level - 4) < 1e-12);
  assert.ok(Math.abs(initial.neck[0] - 60) < 1e-10 && Math.abs(initial.neck[1] - 76) < 1e-10);
  const step = coupleHumanTrunkTapes(current, earlier, endpoint, [1.91, 2.1], 60)!;
  assert.ok(Math.abs(step.level - 2) < 1e-12);
  assert.ok(Math.abs(step.neck[0] - 60) < 1e-10 && Math.abs(step.neck[1] - 76) < 1e-10);
  assert.equal(coupleHumanTrunkTapes(current, earlier, endpoint, [1.91, 1.99], 60), undefined);
  assert.equal(coupleHumanTrunkTapes(current, current, endpoint, [1.91, 2.1], 60), undefined);
  assert.equal(coupleHumanTrunkTapes({
    ...current, block: { ...current.block, slopes: [[1, 2], [2, 4]] },
  }, earlier, endpoint, [1.91, 2.1], 60), undefined);
});
