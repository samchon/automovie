import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePopulationLayoutScatter, IAutoMovieVector3 } from "@automovie/interface";

import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { POISSON_CANDIDATES } from "../poisson-disk/POISSON_CANDIDATES";
import { prepareScatter } from "./prepareScatter";

const SEED: number = 11;
const [ACROSS, ALONG]: readonly [number, number] = [1, 2];

function spread(apart: number): IAutoMoviePopulationLayoutScatter {
  return { kind: "scatter", over: { radius: 1 }, apart };
}

/** A place in a square about the origin. */
const inSquare = (side: number) => (draw: (salt: number) => number): IAutoMovieVector3 =>
  ({ x: side * (draw(ACROSS) - 0.5), y: 0, z: side * (draw(ALONG) - 0.5) });

/** Place each member by its distance from every earlier one, without an index. */
function searchAll(side: number, apart: number, count: number): { places: IAutoMovieVector3[]; crowded: number[] } {
  const places: IAutoMovieVector3[] = [];
  const crowded: number[] = [];
  for (let slot: number = 0; slot < count; ++slot) {
    let best: IAutoMovieVector3 | undefined;
    let room: number = -1;
    for (let trial: number = 0; trial < POISSON_CANDIDATES && room < apart ** 2; ++trial) {
      const place: IAutoMovieVector3 = inSquare(side)((salt) =>
        trial === 0 ? seededValue(SEED, slot, salt) : seededValue(SEED, slot, salt, trial));
      const free: number = places.reduce(
        (least, { x, z }) => Math.min(least, (place.x - x) ** 2 + (place.z - z) ** 2), Infinity);
      if (free > room) [best, room] = [place, free];
    }
    if (room < apart ** 2) crowded.push(slot);
    places.push(best!);
  }
  return { places, crowded };
}

describe("prepareScatter", () => {
  test("places and counts the members as a search of all of them does", () => {
    // A roomy square, a tight one and one whose cells are wider than the gap.
    for (const [side, apart, count] of [[40, 1, 80], [10, 2, 60], [12, 1.3, 90]] as const) {
      const { places, crowded } = searchAll(side, apart, count);
      const scatter = prepareScatter(spread(apart), SEED, inSquare(side))!;
      for (const slot of [count - 1, ...places.keys()])
        assert.deepEqual(scatter.at(slot), places[slot], `slot ${slot} in ${side} m`);
      for (let first: number = 0; first <= count; ++first)
        assert.equal(scatter.crowded(first), crowded.filter((slot) => slot < first).length);
      assert.equal(crowded.length > 0, side < 40);
    }
  });

  test("compares a place with its neighbours alone", () => {
    for (const count of [200, 400]) {
      let trials: number = 0;
      let reads: number = 0;
      const place = inSquare(100);
      const scatter = prepareScatter(spread(1), SEED, (draw) => {
        ++trials;
        const { x, y, z } = place(draw);
        return {
          get x(): number {
            ++reads;
            return x;
          },
          y, z,
        };
      })!;
      assert.equal(scatter.crowded(count), 0);
      // Members a metre apart leave room for 18 in nine cells of a metre: the disks of half a metre
      // about them lie in a square of 4 m, and cover at most 0.907 of it. A trial reads its own place
      // and theirs, and a member is entered in its cell once.
      const bound: number = 19 * trials + count;
      assert.ok(reads > 0 && reads <= bound, `${reads} of ${bound}`);
      // A search of all members reads each earlier one.
      assert.ok((count * (count - 1)) / 2 > bound);
    }
  });
});
