import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_LID_LAW } from "./HUMAN_LID_LAW";
import { listHumanLidKeyRows } from "./listHumanLidKeyRows";

test("each lid is keyed by the channel that moves it farthest each way", (): void => {
  assert.deepEqual(listHumanLidKeyRows(), [
    { channel: "eyeBlink", lid: "upper", levels: [0.25, 0.5, 0.75, 1] },
    { channel: "eyeWide", lid: "upper", levels: [0.5, 1] },
    { channel: "eyeSquint", lid: "lower", levels: [0.5, 1] },
  ]);
});

test("a changed row of the law changes its keys", (): void => {
  const rows = listHumanLidKeyRows({
    ...HUMAN_LID_LAW,
    channels: { ...HUMAN_LID_LAW.channels, cheekSquint: { upper: 0, lower: 0.6 } },
  });
  assert.deepEqual(rows[2], { channel: "cheekSquint", lid: "lower", levels: [1 / 3, 2 / 3, 1] });
});
