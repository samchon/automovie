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
    for (const key of keys) assert.ok(key.rate.y > -Infinity && key.rate.y < Infinity);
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
      const remain = 1 - 2 * t;
      const offset = t * remain * remain;
      assert.equal(key.place.x, offset === 0 || second < 1 ? offset : -offset);
      assert.equal(key.rate.x, (1 - 2 * t) * (1 - 6 * t) || 0);
    }
  }
});

test("a height turns a slow rate against its way no harder as that rate goes to zero", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const [length, way] = [0.4, -0.036];
  const pace = way / length;
  const nodes = [0, length].map((second, index) => ({ second, place: { ...zero, y: way * index } }));
  // A rate is taken up in a time in proportion to it, as a weight does that.
  const keysOf = (rate: number, isEnd: boolean) => easeMassKeys(
    nodes, isEnd ? zero : { ...zero, y: rate }, isEnd ? { ...zero, y: rate } : zero,
    ({ y }) => Math.abs(y) / 4, (_second, _node, _rate, _sign, chord) => chord, () => false, true,
  );
  for (const isEnd of [false, true]) {
    for (const share of [1e-9, 1e-5, 0.1, 0.5, 1]) {
      const keys = keysOf(-share * pace, isEnd);
      let ends = 0;
      for (const [index, to] of keys.entries()) {
        if (index === 0) continue;
        const from = keys[index - 1]!;
        const time = to.second - from.second;
        const speed = (to.place.y - from.place.y) / time;
        const begun = (6 * speed - 4 * from.rate.y - 2 * to.rate.y) / time;
        const ended = (2 * from.rate.y + 4 * to.rate.y - 6 * speed) / time;
        ends = Math.max(ends, Math.abs(begun), Math.abs(ended));
      }
      const most = ((6 + 4 * share) * Math.abs(pace)) / length;
      assert.ok(ends <= most * (1 + 1e-9), `${ends} m/s2 over ${most} m/s2 for ${share}, end ${isEnd}`);
    }
    // A rate that is faster than the way would run beyond it, so it is taken up first.
    assert.equal(keysOf(-2 * pace, isEnd).length, 3);
  }
});

test("a vertical take-up joins the rest with no acceleration step in either direction", (): void => {
  const place = { x: 0, y: 1, z: 0 };
  const zero = { x: 0, y: 0, z: 0 };
  const nodes = [0, 2].map((second) => ({ second, place }));
  for (const sign of [1, -1]) {
    const rate = { ...zero, y: -sign * 2 };
    const keys = easeMassKeys(
      nodes, sign > 0 ? rate : zero, sign > 0 ? zero : rate,
      () => 1, () => place, () => false, true,
    );
    const low = keys.reduce((a, b) => a.place.y < b.place.y ? a : b);
    assert.ok(Math.abs(low.second - (1 - 2 * sign / 3)) < 1e-12);
    assert.ok(Math.abs(low.place.y - (1 - 8 / 27)) < 1e-12);
    assert.ok(low.rate.y === 0);
    let previous: number | undefined;
    for (let index = 1; index < keys.length; ++index) {
      const a = keys[index - 1]!;
      const b = keys[index]!;
      const time = b.second - a.second;
      const speed = (b.place.y - a.place.y) / time;
      const begin = (6 * speed - 4 * a.rate.y - 2 * b.rate.y) / time;
      const end = (2 * a.rate.y + 4 * b.rate.y - 6 * speed) / time;
      assert.ok(Math.min(begin, end) >= -4 - 1e-12);
      if (previous !== undefined) assert.ok(Math.abs(begin - previous) < 1e-12);
      previous = end;
    }
  }
});
