import type { IAutoMovieVector3, IAutoMovieViolationCollector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateRing } from "./validateRing";

function sink(): { items: unknown[][]; push: (...args: unknown[]) => void } {
  const items: unknown[][] = [];
  return { items, push: (...args: unknown[]): void => void items.push(args) };
}

const xz = (points: [number, number][]): IAutoMovieVector3[] => points.map(([x, z]) => ({ x, y: 0, z }));

describe("validateRing", (): void => {
  test("prepares a simple ring with area", (): void => {
    const out = sink();
    const ring = validateRing(xz([[0, 0], [1, 0], [1, 1], [0, 1]]), "$r", "footprint", out as unknown as IAutoMovieViolationCollector);
    assert.notEqual(ring, null);
    assert.equal(Math.abs(ring!.doubleArea), 2);
    assert.equal(out.items.length, 0);
  });

  test("refuses too few points, no area and a self crossing, each once", (): void => {
    for (const [points, pattern] of [
      [xz([[0, 0], [1, 0]]), /at least 3 points, but had 2/],
      [xz([[0, 0], [1, 0], [2, 0]]), /enclose no area/],
      // Edges (0,0)–(2,2) and (2,0)–(0,1) cross at (2/3, 2/3); the lobes'
      // signed areas differ, so the doubled area is −2, not 0.
      [xz([[0, 0], [2, 2], [2, 0], [0, 1]]), /crosses itself/],
    ] as const) {
      const out = sink();
      assert.equal(validateRing(points, "$r", "footprint", out as unknown as IAutoMovieViolationCollector), null);
      assert.equal(out.items.length, 1);
      assert.match(String(out.items[0]![2]), pattern);
    }
  });
});
