import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareFormationCadenceSegment } from "./prepareFormationCadenceSegment";

interface ITake { motion: string; strideMeters: number; periodSeconds: number }

function take(motion: string, strideMeters: number, periodSeconds: number): ITake {
  return { motion, strideMeters, periodSeconds };
}

describe("prepareFormationCadenceSegment", (): void => {
  const walk: ITake = take("walk", 2, 1);
  const idle: ITake = take("idle", 0, 4);
  const step = prepareFormationCadenceSegment({ takes: new Map([["walk", walk], ["idle", idle]]), fallback: walk });
  const start = { take: walk, advance: 1, turn: 0.5 };

  test("advances a striding take by distance and turn over its stride", (): void => {
    assert.deepEqual(step(start, { motion: "walk", seconds: 9, distance: 3, turn: 1 }), { take: walk, advance: 2.5, turn: 1 });
  });

  test("advances a stationary take by time over its period and keeps the turn", (): void => {
    assert.deepEqual(step(start, { motion: "idle", seconds: 2, distance: 3, turn: 1 }), { take: idle, advance: 1.5, turn: 0.5 });
  });

  test("begins a take that is played once where its motion begins and goes on through the gap behind", (): void => {
    const fall = { ...take("fall", 0, 2), once: true };
    const read = prepareFormationCadenceSegment({ takes: new Map([["fall", fall]]), fallback: walk });
    const begun = read(start, { motion: "fall", seconds: 1, distance: 3, turn: 1 });
    assert.deepEqual(begun, { take: fall, advance: 0.5, turn: 0 });
    assert.equal(read(begun, { motion: "fall", seconds: 3, distance: 0, turn: 0 }).advance, 2);
  });

  test("plays the first take for a segment without a motion and leaves the previous cadence unchanged", (): void => {
    assert.deepEqual(step(start, { motion: null, seconds: 0, distance: 1, turn: 0 }).take, walk);
    assert.deepEqual(start, { take: walk, advance: 1, turn: 0.5 });
  });

  test("plays the first take for a motion the figure has no take of", (): void => {
    const gallop = { motion: "gallop", seconds: 9, distance: 3, turn: 1 };
    assert.deepEqual(step(start, gallop), { take: walk, advance: 2.5, turn: 1 });
  });
});
