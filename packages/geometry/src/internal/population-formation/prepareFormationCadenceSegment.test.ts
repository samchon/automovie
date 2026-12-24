import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareFormationCadenceSegment } from "./prepareFormationCadenceSegment";

interface ITake { gait: string; strideMeters: number; periodSeconds: number }

function take(gait: string, strideMeters: number, periodSeconds: number): ITake {
  return { gait, strideMeters, periodSeconds };
}

describe("prepareFormationCadenceSegment", (): void => {
  const walk: ITake = take("walk", 2, 1);
  const idle: ITake = take("idle", 0, 4);
  const step = prepareFormationCadenceSegment({ takes: new Map([["walk", walk], ["idle", idle]]), fallback: walk });
  const start = { take: walk, advance: 1, turn: 0.5 };

  test("advances a striding take by distance and turn over its stride", (): void => {
    assert.deepEqual(step(start, { gait: "walk", seconds: 9, distance: 3, turn: 1 }), { take: walk, advance: 2.5, turn: 1 });
  });

  test("advances a stationary take by time over its period and keeps the turn", (): void => {
    assert.deepEqual(step(start, { gait: "idle", seconds: 2, distance: 3, turn: 1 }), { take: idle, advance: 1.5, turn: 0.5 });
  });

  test("plays the first take for a segment without a gait and leaves the previous cadence unchanged", (): void => {
    assert.deepEqual(step(start, { gait: null, seconds: 0, distance: 1, turn: 0 }).take, walk);
    assert.deepEqual(start, { take: walk, advance: 1, turn: 0.5 });
  });

  test("plays the first take for a gait the figure has no take of, and tells it once", (): void => {
    const told: unknown[][] = [];
    const telling = prepareFormationCadenceSegment({ takes: new Map([["walk", walk], ["idle", idle]]), fallback: walk },
      (...row): void => { told.push(row); });
    const gallop = { gait: "gallop", seconds: 9, distance: 3, turn: 1 };
    assert.deepEqual(telling(telling(start, gallop), gallop), { take: walk, advance: 4, turn: 1.5 });
    assert.deepEqual(told, [["gallop", ["walk", "idle"]]]);
    assert.deepEqual(step(start, gallop), { take: walk, advance: 2.5, turn: 1 });
  });
});
