import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { searchShortestPaths } from "./searchShortestPaths";

describe("searchShortestPaths", (): void => {
  // A cycle 0-1-2-3-4-0 whose edge 4-0 is as long as the way round through 1.
  const links: readonly (readonly [number, number, number])[] = [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 4, 1],
    [4, 0, 4],
  ];
  function edges(
    node: number,
    offer: (other: number, length: number) => void,
  ): void {
    for (const [a, b, length] of links) {
      if (a === node) offer(b, length);
      if (b === node) offer(a, length);
    }
  }

  test("measures each node from its nearest source and keeps the first of equal paths", (): void => {
    const owner: number[] = [0, -1, -1, 3, -1];
    const order: number[] = [];
    const distances: Float64Array = searchShortestPaths({
      count: 5,
      sources: [
        { node: 3, distance: 0.5 },
        { node: 0, distance: 2 },
        { node: 0, distance: 0 },
      ],
      edges,
      reached: (node: number, from: number): void => {
        owner[node] = owner[from]!;
      },
      settled: (node: number): void => {
        order.push(node);
      },
    });
    assert.deepEqual([...distances], [0, 1, 1.5, 0.5, 1.5]);
    assert.deepEqual(owner, [0, 0, 3, 3, 3]);
    assert.deepEqual(order, [0, 3, 1, 2, 4]);
    const tied: number[] = [0, -1, 2, -1, -1];
    searchShortestPaths({
      count: 5,
      sources: [
        { node: 2, distance: 0 },
        { node: 0, distance: 0 },
      ],
      edges,
      reached: (node: number, from: number): void => {
        tied[node] = tied[from]!;
      },
    });
    assert.equal(tied[1], 0);
  });

  test("follows no path as long as the limit", (): void => {
    assert.deepEqual(
      [
        ...searchShortestPaths({
          count: 5,
          sources: [{ node: 0, distance: 0 }],
          edges,
          limit: 2,
        }),
      ],
      [0, 1, Infinity, Infinity, Infinity],
    );
  });
});
