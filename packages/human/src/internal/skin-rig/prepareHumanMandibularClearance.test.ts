import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_TEST_FACES } from "../test/skin-rig/HUMAN_TEST_FACES";
import { prepareHumanMandibularClearance } from "./prepareHumanMandibularClearance";

describe.each(Object.entries(HUMAN_TEST_FACES))("prepareHumanMandibularClearance on a %s face", (_size, { mouth }): void => {
  const line: number = mouth.stomion / 1000;
  /** Vertices beside the wall: 6 mm and 10 mm before it, over the lips' line, and 50 mm before it. */
  const beside: readonly AutoMovieVector3Tuple[] = [
    [0.006, line - 0.010, 0],
    [0.010, line - 0.018, 0.005],
    [0.004, line + 0.005, 0],
    [0.050, line - 0.012, 0],
  ];

  /** Bound a shift of one of them beside an upright wall at x = 0. */
  function prepare(): (vertex: number, shift: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
    const positions: number[] = [
      0, line - 0.030, -0.020,
      0, line - 0.030, 0.020,
      0, line - 0.004, 0.020,
      0, line - 0.004, -0.020,
      ...beside.flat(),
    ];
    const indices: number[] = [0, 1, 2, 0, 2, 3];
    const bound: Uint8Array = Uint8Array.of(1, 1, 1, 1, 0, 0, 0, 0);
    const clamp: ReturnType<typeof prepareHumanMandibularClearance> = prepareHumanMandibularClearance(
      mouth, positions, indices, bound, Float64Array.of(1, 1, 1, 1, 0, 0, 0, 0),
    );
    assert.ok(clamp !== null);
    // The wall is its own from here on.
    indices.fill(0);
    bound.fill(0);
    return (vertex: number, shift: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const soft: Float64Array = new Float64Array(positions.length);
      const v: number = 4 + vertex;
      soft.set(shift, 3 * v);
      clamp(v, beside[vertex]!, beside[vertex]!, soft);
      return [soft[3 * v]!, soft[3 * v + 1]!, soft[3 * v + 2]!];
    };
  }

  test("a shift over the lips' line, no shift and one that spends at most half the gap stay", (): void => {
    const move = prepare();
    for (const [vertex, shift] of [
      [2, [-0.010, 0, 0]], [0, [0, 0, 0]], [0, [-0.002, 0, 0]], [1, [-0.004, 0, 0]], [3, [-0.010, 0, 0]],
    ] as const) assert.deepEqual(move(vertex, [...shift]), [...shift]);
  });

  test("a longer shift keeps its direction and a smaller share of itself", (): void => {
    const move = prepare();
    for (const [vertex, gap] of [[0, 0.006], [1, 0.010], [3, 0.050]] as const) {
      let previous: number = 1;
      for (const share of [0.8, 1.2, 2]) {
        const shift: AutoMovieVector3Tuple = [-share * gap, 0.1 * share * gap, -0.05 * share * gap];
        const moved: AutoMovieVector3Tuple = move(vertex, shift);
        const kept: number = moved[0] / shift[0];
        assert.ok(kept > 0 && kept < previous, `${kept} of a shift of ${share} gaps after ${previous}`);
        for (const axis of [1, 2] as const) assert.ok(Math.abs(moved[axis] - kept * shift[axis]) <= 1e-12);
        previous = kept;
      }
    }
  });

  test("an earlier shift out of the wall's reach changes no later one", (): void => {
    const [fresh, asked] = [prepare(), prepare()];
    const long: AutoMovieVector3Tuple = [-0.040, 0, 0];
    asked(3, [-0.010, 0, 0]);
    asked(0, [-0.012, 0, 0]);
    assert.deepEqual(asked(3, long), fresh(3, long));
    assert.deepEqual(asked(3, long), fresh(3, long));
  });
});
