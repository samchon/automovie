import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { thinHumanHair } from "./thinHumanHair";

type ICranium = Parameters<typeof thinHumanHair>[0];

const open: ICranium = { obstruct: (): null => null };

test("a straight guide keeps a point at every eighth of its length", (): void => {
  const line: number[] = Array.from({ length: 17 }, (_: unknown, k: number): number[] => [k, 0, 0]).flat();
  assert.deepEqual(
    thinHumanHair(open, line, 0.001),
    Array.from({ length: 9 }, (_: unknown, k: number): number[] => [2 * k, 0, 0]).flat(),
  );
});

test("an arc keeps only the points its sagitta needs", (): void => {
  const arc: number[] = Array.from({ length: 65 }, (_: unknown, k: number): number[] => {
    const angle: number = Math.PI / 2 * k / 64;
    return [0.1 * Math.cos(angle), 0.1 * Math.sin(angle), 0];
  }).flat();
  // A chord over n steps of 1.40625 degrees leaves the arc by
  // 0.1 (1 - cos(0.703125 n)), which passes 0.15 mm after four steps.
  const thinned: number[] = thinHumanHair(open, arc, 0.00015);
  assert.deepEqual(thinned, Array.from({ length: 17 }, (_: unknown, k: number): number[] =>
    arc.slice(12 * k, 12 * k + 3)).flat());
});

test("no point is dropped where the longer chord would enter the skin", (): void => {
  const line: number[] = Array.from({ length: 17 }, (_: unknown, k: number): number[] => [k, 0, 0]).flat();
  const blocked: ICranium = {
    obstruct: (from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple): AutoMovieVector3Tuple | null =>
      to[0] - from[0] > 1 && from[0] < 4 ? from : null,
  };
  const thinned: number[] = thinHumanHair(blocked, line, 0.001);
  assert.deepEqual(thinned.filter((_: number, i: number): boolean => i % 3 === 0),
    [0, 1, 2, 3, 4, 6, 8, 10, 12, 14, 16]);
});
