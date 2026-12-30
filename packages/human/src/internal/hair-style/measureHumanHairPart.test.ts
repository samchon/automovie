import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureHumanHairPart } from "./measureHumanHairPart";

test("an interior arc projection measures the part without both endpoint distances", (): void => {
  const arc: AutoMovieVector3Tuple[] = [[1, 0, 0], [0, 1, 0]];
  for (const count of [8, 16]) {
    let reads: number = 0;
    const middle: AutoMovieVector3Tuple = [0.6, 0.8, 0];
    const at: AutoMovieVector3Tuple = new Proxy(middle, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
    for (let i: number = 0; i < count; ++i) assert.equal(measureHumanHairPart(arc, at), 0);
    assert.ok(reads <= 6 * count);
    assert.equal(measureHumanHairPart(arc, [0, -1, 0]), Math.SQRT2);
    assert.equal(measureHumanHairPart([arc[0]!, arc[0]!], [0, 1, 0]), Math.SQRT2);
  }
});
