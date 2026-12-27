import assert from "node:assert/strict";
import { test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { orderLoftRim } from "./orderLoftRim";

const TAU = 2 * Math.PI;
const COUNT = 48;
const chain = Array.from({ length: COUNT }, (_, i) => i);
const near = 0.01;
const point = (turn: number, y: number): readonly [number, number, number] =>
  [cosBinary64(TAU * turn), y, sinBinary64(TAU * turn)];

test.each([-1, 1])("a single branch sampled backwards by a fan keeps its measured exits, winding %i", (sign) => {
  const turns = chain.map((i) => sign * i / COUNT);
  const points = turns.map((angle) => point(angle, 0));
  const walk = chain.slice();
  // The vertices of one fan look at a short piece twice. No exit
  // changes its bearing or owner, and the seam may split the fan.
  walk.splice(4, 4, 6, 4, 5, 7);
  const keep = walk.slice();
  for (const direction of [1, -1]) {
    for (const seam of chain) {
      const rotate = (ids: number[]) => chain.map((i) => ids[(seam + direction * i + COUNT) % COUNT]!);
      let reads = 0;
      const ordered = orderLoftRim(rotate(walk), (i) => {
        ++reads;
        return turns[i]!;
      }, points, near, (i) => points[i]![1]);
      assert.deepEqual(ordered, rotate(chain));
      assert.equal(reads, COUNT);
    }
  }
  assert.deepEqual(walk, keep);
  assert.equal(orderLoftRim(chain, (i) => turns[i]!, points, near, () => 0), chain);
});

test.each([0, 0.5])("a real fold survives a complete turn with a sampling shift of %s", (shift) => {
  // Height sin(t) and angle t + 2 sin(t) define a simple space curve.
  // At pi three distinct points have one bearing, two facing the same way.
  const parameters = chain.map((i) => TAU * (i + shift) / COUNT);
  const turns = parameters.map((t) => (t + 2 * sinBinary64(t)) / TAU);
  const points = turns.map((turn, i) => point(turn, sinBinary64(parameters[i]!)));
  assert.ok(turns.some((angle, i) => i > 0 && angle < turns[i - 1]!));
  for (const seam of chain) {
    const order = [...chain.slice(seam), ...chain.slice(0, seam)];
    assert.deepEqual(orderLoftRim(order, (i) => turns[i]!, points, near, (i) => points[i]![1]), order);
    order.reverse();
    assert.deepEqual(orderLoftRim(order, (i) => turns[i]!, points, near, (i) => points[i]![1]), order);
  }
});

test("two outward exits at the same or neighbouring bearings keep distinct stations", () => {
  const walk = chain.slice();
  walk.splice(5, 3, 7, 6, 5);
  for (const shift of [0, 0.001]) {
    const turns = chain.map((i) => i / COUNT);
    turns[7] = turns[5]! + shift;
    const points = turns.map((turn, i) => point(turn, i === 7 ? 1 : 0));
    assert.deepEqual(orderLoftRim(walk, (i) => turns[i]!, points, near, (i) => points[i]![1]), walk);
  }
});

test("two close exits can agree in arc length while differing in station", () => {
  const turns = [0, 0.02, 0.01, 0.03, 0.25, 0.5, 0.75];
  const radius = 100 / TAU;
  const points = turns.map((angle, i) => {
    const [x, , z] = point(angle, 0);
    return [radius * x, i === 2 ? 0.1 : 0, radius * z] as const;
  });
  for (const [seam] of turns.entries()) for (const sign of [-1, 1]) {
    const order = turns.map((_, i) => (seam + sign * i + turns.length) % turns.length);
    assert.deepEqual(orderLoftRim(order, (i) => turns[i]!, points, near, (i) => points[i]![1]), order);
  }
});
