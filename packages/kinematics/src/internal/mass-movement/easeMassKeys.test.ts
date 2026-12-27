import assert from "node:assert/strict";
import { test } from "vitest";

import { easeMassKeys } from "./easeMassKeys";

test("a take-up that ends just before a key goes on to it", (): void => {
  const rate = { x: 1, y: 0, z: 0 };
  const taken = 0.2996;
  // The mass comes in at 1 m/s and shall be 2 cm farther on at the next key.
  const nodes = [0, 0.3, 0.6].map((second, index) => ({ second, place: { x: 0.02 * index, y: 0, z: 0 } }));
  const keys = easeMassKeys(nodes, rate, null, () => taken, (_second, _node, _rate, _sign, chord) => chord);
  assert.deepEqual(keys.map(({ second }) => second), [0, 0.3, 0.6]);
  // The change of speed at both ends of each piece, which no contact throws harder than the take-up does.
  for (const [index, to] of keys.entries()) {
    if (index === 0) continue;
    const from = keys[index - 1]!;
    const time = to.second - from.second;
    const way = to.place.x - from.place.x;
    const begun = (6 * way) / (time * time) - (4 * from.rate.x + 2 * to.rate.x) / time;
    const ended = (2 * from.rate.x + 4 * to.rate.x) / time - (6 * way) / (time * time);
    assert.ok(Math.max(Math.abs(begun), Math.abs(ended)) <= 4 / taken, `${begun} and ${ended} m/s2 before ${to.second} s`);
  }
  // With time left the key stays, and so it does where nothing is left to go.
  assert.equal(easeMassKeys(nodes, rate, null, () => 0.1, (_second, _node, _rate, _sign, chord) => chord).length, 4);
  assert.equal(easeMassKeys(nodes, rate, null, () => taken, () => nodes[1]!.place).length, 4);
});

test("mass keys stay distinct when a take-up time rounds to either neighboring knot", (): void => {
  const place = { x: 0, y: 0, z: 0 };
  const rate = { x: 0, y: 1, z: 0 };
  const middle = 1.25;
  const nodes = [1, middle, 1.5].map((second) => ({ second, place }));
  const read = (span: number, interior: boolean) => easeMassKeys(
    interior ? nodes : [nodes[0]!, nodes[2]!],
    rate, rate, () => span, () => place,
  );
  const rounds = 0.25 - Number.EPSILON / 8;
  assert.ok(rounds < 0.25);
  for (const interior of [true, false]) {
    const keys = read(rounds, interior);
    assert.deepEqual(keys.map(({ second }) => second), [1, middle, 1.5]);
    for (const key of keys) assert.ok(Number.isFinite(key.rate.y));
  }
  const distinct = read(0.25 - Number.EPSILON, true);
  assert.deepEqual(
    distinct.map(({ second }) => second),
    [1, middle - Number.EPSILON, middle, middle + Number.EPSILON, 1.5],
  );
});

test("passed keys return on both end cubics in one ordered sweep", (): void => {
  const place = { x: 0, y: 0, z: 0 };
  const rate = { x: 1, y: 0, z: 0 };
  for (const count of [32, 64]) {
    let reads: number = 0;
    const nodes = Array.from({ length: count + 1 }, (_, index) => ({
      get second(): number {
        ++reads;
        return 2 * index / count;
      },
      place,
      passes: index > 0 && index < count,
    }));
    const keys = easeMassKeys(nodes, rate, rate, () => 0.5, () => place);
    assert.ok(reads <= 16 * (count + 1), String(reads));
    assert.equal(keys.length, count + 1);
    for (const [index, key] of keys.entries()) {
      const second = 2 * index / count;
      assert.equal(key.second, second);
      const t = Math.min(second, 2 - second, 0.5);
      const offset = t * (1 - 2 * t) ** 2;
      assert.equal(key.place.x, offset === 0 || second < 1 ? offset : -offset);
      assert.equal(key.rate.x, (1 - 2 * t) * (1 - 6 * t) || 0);
    }
  }
});
