import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { settleMasterGain } from "./settleMasterGain";

/** The gains of the masters made for a loudness that a gain gives, and the closest of them. */
function settle(
  loudnessOf: (gainDb: number) => number,
  target: number,
  first: number,
  highest: number = 100,
): { readonly gains: readonly number[]; readonly miss: number; readonly gain: number } {
  const gains: number[] = [];
  const kept: number[] = [];
  const { miss, gain } = settleMasterGain<{ miss: number; gain: number }>({
    first,
    highest,
    toleranceLu: 0.5,
    master: (gainDb, closest) => {
      gains.push(gainDb);
      kept.push(closest?.gain ?? NaN);
      return { miss: target - loudnessOf(gainDb), gain: gainDb };
    },
  });
  const misses: number[] = gains.map((gainDb): number => Math.abs(target - loudnessOf(gainDb)));
  assert.equal(Math.abs(miss), Math.min(...misses));
  // Each master is told the closest one before it.
  assert.deepEqual(kept.slice(1), misses.slice(1).map((_, index): number =>
    gains[misses.indexOf(Math.min(...misses.slice(0, index + 1)))]!));
  return { gains, miss, gain };
}

/** A limiter that lets a share of each dB above its threshold through. */
const limited = (share: number) => (gainDb: number): number =>
  gainDb < 0 ? gainDb : gainDb * share;

describe("the gain of a master", (): void => {
  test("is the first one where nothing is limited, and one correction for a little", (): void => {
    assert.deepEqual(settle((gainDb) => gainDb - 30, -23, 7).gains, [7]);
    assert.deepEqual(settle(limited(0.9), 6, 6).gains, [6, 6.6]);
  });

  test("follows what a strong limiter lets through, instead of the whole miss each time", (): void => {
    // A tenth of each dB goes through. The third master stands on the line through two.
    const { gains, miss }: ReturnType<typeof settle> = settle(limited(0.1), 6, 6);
    assert.equal(gains.length, 3);
    assert.ok(Math.abs(gains[2]! - 60) < 1e-9 && Math.abs(miss) < 1e-9);
    // One that lets ever less through needs few more.
    assert.ok(settle((gainDb) => 10 * (1 - Math.exp(-gainDb / 20)), 9, 9).gains.length <= 5);
  });

  test("goes to the highest one at once where the ceiling keeps the target away", (): void => {
    const { gains, miss, gain }: ReturnType<typeof settle> = settle(
      (gainDb) => Math.min(gainDb, 2), 8, 8, 70,
    );
    assert.deepEqual(gains, [8, 14, 70]);
    assert.equal(miss, 6);
    assert.equal(gain, 8);
  });

  test("halves its range where blocks that begin to count throw the loudness over the target", (): void => {
    // No gain meets 10: below 7.3 dB it is 6 at most, above at least 14.
    const { gains, miss }: ReturnType<typeof settle> = settle(
      (gainDb) => gainDb < 7.3 ? gainDb - 1.4 : gainDb + 7, 10, 7,
    );
    assert.ok(Math.abs(miss) > 0.5);
    // From a range of 4.4 dB down to 0.001 dB takes 13 halvings.
    assert.ok(gains.length <= 2 + 2 * 13, `${gains.length}`);
    // A target beyond the throw is still met.
    assert.ok(Math.abs(settle(
      (gainDb) => gainDb < 7.3 ? gainDb - 1.4 : gainDb + 7, 15, 7,
    ).miss) <= 0.5);
  });

  test("lifts a silent master to the highest gain, and keeps it if that is silent too", (): void => {
    assert.deepEqual(settle((gainDb) => gainDb < 20 ? -Infinity : gainDb - 60, -23, 5, 37).gains, [5, 37]);
    assert.equal(settleMasterGain({
      first: 5, highest: 9, toleranceLu: 0.5, master: (gain) => ({ gain, miss: Infinity }),
    }).gain, 5);
  });
});
