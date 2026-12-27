import assert from "node:assert/strict";

import { test } from "vitest";

import type { IHumanMouth } from "./IHumanMouth";
import { drawHumanLips } from "./drawHumanLips";

test.each([0.18, 0.95])("both lips share each contact and one corner for a slit of half height %f mm", (cut): void => {
  const half: number = 25;
  const breadth: number = 10;
  const middle = (side: number): number => 1400 - 2 * side * side;
  const depth = (x: number, y: number): number => 120 - x / 4 + (y - 1400) / 5;
  let contacts: number = 0;
  let queries: number = 0;
  let corners: number = 0;
  const mouth: IHumanMouth = {
    half, breadth, middle, lap: 4, under: 2,
    beside: () => 0,
    border: (side, name) => [middle(side) + (name === "upper" ? 6 : -8) * (1 - side), 117 - side],
    contact: (side) => {
      ++contacts;
      return [middle(side), depth(half * side, middle(side)) - 2];
    },
    slit: { cut, open: { from: 0.2, to: 0.8 }, front: () => 121, behind: () => 100 },
  };
  const { rows, start, end, detail } = drawHumanLips({
    front: (x, y) => {
      ++queries;
      if (x === half && y === middle(1)) ++corners;
      return depth(x, y);
    },
    steep: () => 1,
  }, mouth);
  assert.equal(detail, Math.max(0.35, Math.min(0.5, cut / 1.8)));
  assert.equal(rows.length, 31);
  assert.equal(contacts, 13);
  assert.equal(corners, 1);
  // The first ten sections of each lip use their border directly.
  // With the taller cut, the upper red at 89% is already thinner than
  // the required wall and has to be extended on the skin.
  assert.equal(queries, cut === 0.18 ? 178 : 179);
  for (let i: number = 15; i < rows.length; ++i) {
    const row = rows[i]!;
    if (i > 15) assert.deepEqual(rows[30 - i], row.map(([x, y, z]) => [-x, y, z]));
    const [x, y, z] = row[12]!;
    if (i === 15) {
      assert.deepEqual(row[5], [0, 1406, 117]);
      assert.deepEqual(row[19], [0, 1392, 117]);
    }
    const side: number = Math.min(1, x / half);
    assert.equal(y, middle(side));
    const t: number = Math.max(0, Math.min(1, (x - half) / mouth.lap));
    assert.equal(z, depth(x, y) - 2 * (1 - t * t * (3 - 2 * t)));
    assert.ok(row[11]![1] > y && row[13]![1] < y);
  }
  assert.deepEqual(start, [-end![0], end![1], end![2]]);
  assert.equal(end![0], half + breadth);
  assert.equal(end![1], middle(1));
});
