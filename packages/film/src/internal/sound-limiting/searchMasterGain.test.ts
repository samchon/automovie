import assert from "node:assert/strict";
import { test } from "vitest";
import { searchMasterGain } from "./searchMasterGain";

/** Search `loudness(gain) = target`, and count the measurements. */
function search(
  loudness: (gain: number) => number, target: number, start: number, highest: number = 70,
): { gain: number; miss: number; count: number } {
  let count: number = 0;
  const gain: number = searchMasterGain((value): number => {
    assert.ok(value <= Math.max(start, highest));
    ++count;
    return target - loudness(value);
  }, start, highest);
  return { gain, miss: target - loudness(gain), count };
}

test("a mix without limiting is measured once", (): void => {
  assert.deepEqual(search((gain): number => gain - 30, -23, 7), { gain: 7, miss: 0, count: 1 });
});

test("the search meets the target through every kind of limiting", (): void => {
  // Full rate, then a tenth of a decibel for each decibel.
  const knee = (gain: number): number => gain < 5 ? gain - 30 : -25 + (gain - 5) / 10;
  // The loud part is held and hides the quiet part under the gate for 20 dB.
  const plateau = (gain: number): number => gain < 5 ? gain - 30 : -25 + Math.max(0, gain - 25);
  // A saturating limiter.
  const curve = (gain: number): number => -20 - 10 * Math.exp(-gain / 10);
  for (const [loudness, start] of [[knee, 7], [plateau, 7], [curve, 7]] as const) {
    const { miss, count } = search(loudness, -23, start);
    assert.ok(Math.abs(miss) <= 0.01, `${miss}`);
    assert.ok(count < 20, `${count}`);
  }
});

test("a mix that begins too loud, or under the gate, is searched too", (): void => {
  assert.ok(Math.abs(search((gain): number => 2 * gain, -23, 0).miss) <= 0.01);
  assert.ok(Math.abs(search((gain): number => gain < 3 ? -Infinity : gain - 40, -23, 0).miss) <= 0.01);
});

test("a target out of reach ends with the nearest gain", (): void => {
  const held = search((gain): number => Math.min(gain - 30, -25), -23, 7);
  assert.equal(held.miss, 2);
  assert.ok(held.count < 10);
  // The loudness jumps over the target.
  const jump = search((gain): number => gain < 20 ? -26 : -22, -23, 7);
  assert.equal(jump.miss, -1);
  assert.ok(jump.count < 45, `${jump.count}`);
});
