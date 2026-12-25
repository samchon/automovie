import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareNearEdges } from "./prepareNearEdges";

const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });

describe("prepareNearEdges", (): void => {
  // Edges of length 1 along X, at the whole numbers of a line along Z.
  const edges = Array.from({ length: 40 }, (_, k: number) => ({ a: at(0, 0, k), b: at(1, 0, k) }));

  test("finds the edges within reach of a triangle, those just at it too", (): void => {
    const triangle: IAutoMovieVector3[] = [at(0, 0, 10), at(1, 0, 10), at(0, 0, 12)];
    assert.deepEqual(
      prepareNearEdges(edges, 2)(triangle).sort((a: number, b: number): number => a - b),
      [8, 9, 10, 11, 12, 13, 14],
    );
  });

  test("finds none where all are farther, and none among none", (): void => {
    const triangle: IAutoMovieVector3[] = [at(0, 5, 10), at(1, 5, 10), at(0, 5, 12)];
    assert.deepEqual(prepareNearEdges(edges, 2)(triangle), []);
    assert.deepEqual(prepareNearEdges([], 2)(triangle), []);
  });
});
