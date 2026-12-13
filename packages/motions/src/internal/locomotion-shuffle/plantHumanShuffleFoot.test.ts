import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

import type { IHumanShuffle } from "./IHumanShuffle";
import type { IHumanShuffleSpan } from "./IHumanShuffleSpan";
import { plantHumanShuffleFoot } from "./plantHumanShuffleFoot";

/** A 2 s shuffle. */
function shuffle(props: Partial<IHumanShuffle>): IHumanShuffle {
  return { end: 2, ...props } as IHumanShuffle;
}

/** Two swings, 0.2 to 0.6 s and 1 to 1.4 s. */
const WINDOWS: readonly IHumanShuffleSpan[] = [
  { start: 0.2, end: 0.6 },
  { start: 1, end: 1.4 },
];

function spans(contacts: readonly IAutoMovieMotionHumanPreparedContact[]): number[][] {
  return contacts.map(({ start, end }) => [start, end]);
}

describe("plantHumanShuffleFoot", () => {
  test("plants the foot on the ground between its swings, as shares of the shuffle", () => {
    const plants = plantHumanShuffleFoot(shuffle({}), "left", WINDOWS);
    assert.deepEqual(spans(plants), [
      [0, 0.1],
      [0.3, 0.5],
      [0.7, 1],
    ]);
    for (const plant of plants) {
      assert.equal(plant.part, "leftFoot");
      assert.equal(plant.kind, "plant");
      assert.equal(plant.socket, undefined);
      assert.deepEqual(plant.support, { kind: "ground" });
    }
  });

  test("keeps a pivot foot planted through the whole shuffle", () => {
    const plants = plantHumanShuffleFoot(shuffle({ pivot: "right" }), "right", WINDOWS);
    assert.deepEqual(spans(plants), [[0, 1]]);
    assert.equal(plants[0]!.part, "rightFoot");
    assert.equal(plants[0]!.socket, "ball");
  });

  test("plants an airborne entry foot only once it has landed", () => {
    assert.deepEqual(spans(plantHumanShuffleFoot(shuffle({ airborne: "left" }), "left", WINDOWS)), [
      [0.3, 0.5],
      [0.7, 1],
    ]);
  });

  test("leaves out a plant of no length before a swing at the start", () => {
    const early: readonly IHumanShuffleSpan[] = [{ start: 0, end: 0.6 }];
    assert.deepEqual(spans(plantHumanShuffleFoot(shuffle({}), "left", early)), [[0.3, 1]]);
  });
});
