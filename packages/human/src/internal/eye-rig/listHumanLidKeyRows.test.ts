import assert from "node:assert/strict";
import { test } from "vitest";

import { listHumanLidKeyRows } from "./listHumanLidKeyRows";
import { listHumanLidShares } from "./listHumanLidShares";
import { listHumanLidStops } from "./listHumanLidStops";

test("a silent blink and squint leave the next active channels in charge of the lids", () => {
  const rows = listHumanLidStops("left", [
    { channel: "eyeDroopLeft", joint: "leftUpperLid", flexion: 15, twist: 0, abduction: 0 },
    { channel: "eyeWideLeft", joint: "leftUpperLid", flexion: -60, twist: 0, abduction: 0 },
    { channel: "cheekSquintLeft", joint: "leftLowerLid", flexion: -3, twist: 0, abduction: 0 },
    { channel: "eyeBlinkRight", joint: "rightUpperLid", flexion: 30, twist: 0, abduction: 0 },
  ], 30);
  assert.deepEqual(rows, [
    { channel: "eyeDroop", lid: "upper", levels: [0.5, 1] },
    { channel: "eyeWide", lid: "upper", levels: [0.125, 0.25, 0.375, 0.5] },
    { channel: "cheekSquint", lid: "lower", levels: [0.5, 1] },
  ]);
});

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
