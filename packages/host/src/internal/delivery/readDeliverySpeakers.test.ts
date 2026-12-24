import type { IAutoMovieSoundLayout } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DELIVERY_CHANNEL_LAYOUTS } from "./DELIVERY_CHANNEL_LAYOUTS";
import { DELIVERY_CHANNEL_PLACES } from "./DELIVERY_CHANNEL_PLACES";
import { readDeliverySpeakers } from "./readDeliverySpeakers";

function angles(layout: string, channels: number): number[] | undefined {
  return readDeliverySpeakers(layout, channels)?.map(
    ({ azimuthDegrees }: IAutoMovieSoundLayout.ISpeaker): number => azimuthDegrees,
  );
}

describe("readDeliverySpeakers", () => {
  test("puts the surround pair of five channels at 110 degrees and behind a side pair at 135", () => {
    // ITU-R BS.775 for five channels, system F of ITU-R BS.2051 for seven.
    assert.deepEqual(angles("5.1", 6), [30, -30, 0, 0, 110, -110]);
    assert.deepEqual(angles("7.1", 8), [30, -30, 0, 0, 135, -135, 90, -90]);
    assert.deepEqual(angles("quad", 4), [30, -30, 135, -135]);
  });

  test("puts the front pair of the 24 channels at 60 degrees", () => {
    // System H of ITU-R BS.2051: M+060 and M-060, with M+030 and M-030 between them.
    const large: IAutoMovieSoundLayout.ISpeaker[] | null = readDeliverySpeakers("22.2", 24);
    assert.ok(large);
    const at: Map<string, number> = new Map(
      large.map(({ label, azimuthDegrees }: IAutoMovieSoundLayout.ISpeaker): [string, number] => [label, azimuthDegrees]),
    );
    assert.deepEqual(["FL", "FR", "FLC", "FRC"].map((label: string): number | undefined => at.get(label)), [60, -60, 30, -30]);
    assert.equal(large.filter(({ lowFrequencyEffects }: IAutoMovieSoundLayout.ISpeaker): boolean => lowFrequencyEffects === true).length, 2);
  });

  test("reads the channels that a layout without a name lists, in their order", () => {
    assert.deepEqual(readDeliverySpeakers("3 channels (LFE+FR+SL)", 3), [
      { label: "LFE", azimuthDegrees: 0, lowFrequencyEffects: true },
      { label: "FR", azimuthDegrees: -30 },
      { label: "SL", azimuthDegrees: 90 },
    ]);
  });

  test("gives nothing where the layout does not say where a loudspeaker stands", () => {
    for (const [layout, channels] of [
      ["6 channels", 6],
      ["ambisonic 1", 4],
      ["2 channels (FL+USR70)", 2],
      ["5.1", 5],
    ] as const)
      assert.equal(readDeliverySpeakers(layout, channels), null);
  });

  test("names every layout by channels it knows, in the order of FFmpeg's bits", () => {
    const order: string[] = Object.keys(DELIVERY_CHANNEL_PLACES);
    for (const [name, text] of Object.entries(DELIVERY_CHANNEL_LAYOUTS)) {
      const ranks: number[] = text.split("+").map((label: string): number => order.indexOf(label));
      assert.ok(ranks.every((rank: number, index: number): boolean => rank > (ranks[index - 1] ?? -1)), name);
    }
  });
});
