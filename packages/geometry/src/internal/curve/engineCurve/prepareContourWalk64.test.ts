import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieObservation } from "../../../geometry/curve/IAutoMovieObservation";
import { prepareContourWalk64 } from "./prepareContourWalk64";
import { tessellateContourStrip64 } from "./tessellateContourStrip64";

/** The whole table for one question, filled forward: its cheapest walk and nothing kept. */
function whole(
  n: number,
  m: number,
  area: (step: number) => number,
  forbidden: readonly number[],
): ReturnType<ReturnType<typeof prepareContourWalk64>> {
  const best: Map<string, { score: number; steps: number[] }> = new Map([["0,0,0", { score: 0, steps: [] }]]);
  for (let i: number = 0; i <= n; ++i)
    for (let j: number = 0; j <= m; ++j)
      for (let flags: number = 0; flags < 4; ++flags) {
        const here = best.get(`${i},${j},${flags}`);
        if (here === undefined) continue;
        for (const second of [0, 1]) {
          const step: number = (i * (m + 1) + j) * 2 + second;
          if ((second ? j === m : i === n) || forbidden.includes(step)) continue;
          const crossed: number = second ? (i > 0 && i < n ? 2 : 0) : j > 0 && j < m ? 1 : 0;
          const key: string = `${i + 1 - second},${j + second},${flags | crossed}`;
          const score: number = here.score + area(step);
          if (score < (best.get(key)?.score ?? Infinity)) best.set(key, { score, steps: [step, ...here.steps] });
        }
      }
  return best.get(`${n},${m},3`);
}

/** Areas of small whole numbers, so that many walks cost the same, and one step without an area. */
const area = (step: number): number => step === 9 ? Infinity : 1 + (step * 7) % 4;

describe("prepareContourWalk64", (): void => {
  test("gives the walk of a whole table for every growing and shrinking set of steps", (): void => {
    const [n, m] = [4, 5];
    const walk = prepareContourWalk64(n, m, area);
    const search = (forbidden: readonly number[], depth: number): void => {
      const found = walk(forbidden);
      assert.deepEqual(found, whole(n, m, area, forbidden), forbidden.join());
      if (depth > 0)
        for (const step of found?.steps ?? []) search([...forbidden, step], depth - 1);
    };
    search([], 3);
  });

  test("finds no walk where every step from the start is forbidden, and goes on beside it", (): void => {
    const walk = prepareContourWalk64(3, 3, (): number => 1);
    assert.equal(walk([0, 1]), undefined);
    assert.equal(walk([0])!.steps.length, 6);
    assert.equal(walk([1])!.steps.at(-1), 0);
    assert.equal(prepareContourWalk64(3, 3, (): number => Infinity)([]), undefined);
  });

  test("settles only the cells that a further step changes", (): void => {
    const size: number = 40;
    let read: number = 0;
    const walk = prepareContourWalk64(size, size, (step): number => {
      ++read;
      return 1 + (step * 7) % 4;
    });
    const cost = (forbidden: readonly number[]): number => {
      const before: number = read;
      walk(forbidden);
      return read - before;
    };
    // The whole table reads each of its steps once.
    assert.equal(read, 2 * size * (size + 1));
    const { steps } = walk([])!;
    const [last, first]: number[] = [steps[0]!, steps.at(-1)!];
    assert.equal(cost([]), 0);
    // The last step changes the last cell alone, the first one much of the table.
    assert.ok(cost([last]) <= 2);
    const early: number = cost([first]);
    assert.ok(early > 100 && early <= 2 * size * (size + 1), `${early}`);
    // A sibling keeps what its parent settled.
    assert.ok(cost([first, last]) <= 2);
    assert.equal(cost([first]), 0);
  });
});

test("two rings that touch in one point give an unqualified strip, though no walk stays manifold", (): void => {
  const ring = (points: AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] => points;
  let observed: IAutoMovieObservation | undefined;
  let tiles: number = 0;
  tessellateContourStrip64(
    ring([[2, 0, 0], [-1, 0, 1], [-1, 0, -1]]),
    ring([[2, 0, 0], [-1, 1, 1], [-1, 1, -1]]),
    (): void => void ++tiles,
    (point): string => point.join(),
    (observation): void => void (observed = observation),
  );
  assert.equal(observed!.qualified, false);
  assert.ok(tiles > 0 && observed!.expandedConflicts > 1);
  assert.ok(observed!.diagnostics.some((text: string): boolean => text.startsWith("No qualified periodic path")));
});
