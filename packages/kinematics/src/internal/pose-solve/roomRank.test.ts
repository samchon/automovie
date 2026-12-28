import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPoseProblem } from "./IPoseProblem";
import { roomRank } from "./roomRank";

test("roomRank produces a structured room without dense matrix and sums only sparse line terms", (): void => {
  const measure = (size: number): number => {
    const freedoms: readonly IPoseProblem.IFreedom[] = Array.from({ length: size }, (_, index) => ({
      body: 0,
      kind: "turn",
      axis: -1,
      coordinate: index,
      scale: 1,
      width: 1,
      step: 0.5,
      cost: 1,
      comfort: null,
      habit: false,
    }));
    const rawOffsets: Float64Array = Float64Array.from({ length: size }, (_, index) => (index + 1) * 0.01);
    let offsetReads: number = 0;
    const offsets = new Proxy(rawOffsets, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++offsetReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const lines = Array.from({ length: 4 }, (_, index) => ({
      terms: [[index, 1], [index + 1, -0.5]] as readonly (readonly [number, number])[],
      room: 0.25,
      limit: { type: "limit" as const, body: "b", part: `l${index}`, field: "range", limit: { value: 1, unit: "deg" as const } },
    }));
    const least: Float64Array = new Float64Array(size).fill(-1);
    const most: Float64Array = new Float64Array(size).fill(1);
    const rank = roomRank(freedoms, { least, most, lines }, 1, offsets);
    assert.equal(rank.kind, "room");
    assert.equal(rank.lower.length, size + lines.length);
    assert.equal(rank.upper.length, size + lines.length);
    for (let index: number = 0; index < lines.length; ++index) {
      const expected: number = 0.25 + rawOffsets[index]! - 0.5 * rawOffsets[index + 1]!;
      assert.equal(rank.upper[size + index], expected);
    }
    return offsetReads;
  };
  // Each unknown reads its offset once, plus 2 sparse terms per line (8 reads), never size * lines.
  assert.equal(measure(16), 16 + 8);
  assert.equal(measure(32), 32 + 8);
});
