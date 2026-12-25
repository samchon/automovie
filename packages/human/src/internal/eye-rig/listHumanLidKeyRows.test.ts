import assert from "node:assert/strict";
import { test } from "vitest";

import { listHumanLidKeyRows } from "./listHumanLidKeyRows";
import { listHumanLidShares } from "./listHumanLidShares";

test("each lid is keyed by the channel that moves it farthest each way", (): void => {
  assert.deepEqual(listHumanLidKeyRows(), [
    { channel: "eyeBlink", lid: "upper", levels: [0.25, 0.5, 0.75, 1] },
    { channel: "eyeWide", lid: "upper", levels: [0.5, 1] },
    { channel: "eyeSquint", lid: "lower", levels: [0.5, 1] },
  ]);
});

test("a changed way of a lid changes its keys", (): void => {
  const rows = listHumanLidKeyRows(listHumanLidShares().map(([channel, lids]) =>
    [channel, channel === "cheekSquint" ? { upper: 0, lower: 0.6 } : lids] as const));
  assert.deepEqual(rows[2], { channel: "cheekSquint", lid: "lower", levels: [1 / 3, 2 / 3, 1] });
});
