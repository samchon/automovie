import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layParts } from "./layParts";
import type { IScenePart } from "./structures/IScenePart";

const plays = { type: "case", name: "any", person: "any" } as const;

describe("layParts", (): void => {
  test("parts of one player follow each other and others begin together", (): void => {
    const parts: readonly IScenePart[] = [
      { id: "squats", player: "ada", plays }, { id: "runs", from: 1, plays }, { id: "presses", player: "ada", plays },
    ];
    const { parts: [squats, runs, presses], seconds } = layParts(parts, ({ id }) => (id === "runs" ? 3 : 2));
    assert.equal(seconds, 4);
    assert.deepEqual([squats!.from, runs!.from, presses!.from], [0, 1, 2]);
    assert.equal(layParts.secondOf(squats!, 1.5), 1.5);
    assert.equal(layParts.secondOf(squats!, 2), null);
    assert.equal(layParts.secondOf(presses!, 1.5), null);
    assert.equal(layParts.secondOf(presses!, 3), 1);
    // It waits in its first moment and stays in its last one.
    assert.equal(layParts.secondOf(runs!, 0.5), 0);
    assert.equal(layParts.secondOf(runs!, 9), 3);
  });
});
