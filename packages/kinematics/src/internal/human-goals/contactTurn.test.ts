import type { IAutoMovieMotionContactFreedom as Freedom } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { contactTurn } from "./contactTurn";

describe("contactTurn", () => {
  it("reads the line and the ends of each turn that a freedom leaves open", () => {
    const up = { x: 0, y: 1, z: 0 };
    assert.deepEqual(contactTurn({ type: "sphere", normal: { x: 0, y: 4, z: 0 } }), { axis: up, from: -Infinity, to: Infinity, bias: 0 });
    assert.deepEqual(contactTurn({ type: "cylinder", axis: { x: 0, y: 0, z: 1 } })?.axis, { x: 0, y: 0, z: 1 });
    // Without a wish the turn starts from the end that is nearest to none.
    assert.deepEqual(contactTurn({ type: "slab", normal: up, turn: { from: 10, to: 50 } }), { axis: up, from: 10, to: 50, bias: 10 });
    assert.equal(contactTurn({ type: "slab", normal: up, turn: { from: -10, to: 50 }, bias: 35 })?.bias, 35);
    const fixed = contactTurn({ type: "fixed" });
    assert.deepEqual([fixed?.from, fixed?.to], [0, 0]);
  });

  it("answers null for a freedom without a law or with broken ends", () => {
    const refused: readonly Freedom[] = [
      { type: "sphere", normal: { x: 0, y: 1, z: 0 }, round: { radius: 0.1, band: 20 } },
      { type: "sphere", normal: { x: 0, y: 0, z: 0 } },
      { type: "slab", normal: { x: 0, y: 1, z: 0 }, turn: { from: 20, to: 10 } },
      { type: "slab", normal: { x: 0, y: 1, z: 0 }, turn: { from: 0, to: 10 }, bias: 15 },
    ];
    for (const freedom of refused) assert.equal(contactTurn(freedom), null);
  });
});
