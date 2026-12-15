import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyRootsPrepareInside } from "./humanBodyRootsPrepareInside";

/**
 * An L of `[station, phase]` corners whose notch is the upper right quarter:
 * inside are `0 <= s < 20, 0 < t < 1` and `0 <= s < 10, 1 <= t < 2`. Each
 * coordinate sits behind a counting getter.
 */
function ell(): { loop: [number, number][]; plain: [number, number][]; reads: () => number } {
  let reads: number = 0;
  const plain: [number, number][] = [[0, 0], [20, 0], [20, 1], [10, 1], [10, 2], [0, 2]];
  const loop: [number, number][] = plain.map((corner: [number, number]): [number, number] => {
    const counted: [number, number] = [0, 0];
    for (let c: number = 0; c < 2; ++c)
      Object.defineProperty(counted, c, {
        get: (): number => {
          ++reads;
          return corner[c]!;
        },
      });
    return counted;
  });
  return { loop, plain, reads: (): number => reads };
}

/** Membership of the L by its region, phase taken within one turn of 1. */
function expected(s: number, t: number): boolean {
  const phase: number = t - 2 * Math.PI * Math.round((t - 1) / (2 * Math.PI));
  if (s < 0 || s >= 20 || phase <= 0 || phase >= 2) return false;
  return phase < 1 || s < 10;
}

describe("humanBodyRootsPrepareInside", (): void => {
  test("copies the loop once and answers cell queries without reading it", (): void => {
    const { loop, plain, reads } = ell();
    const inside: (s: number, t: number) => boolean = humanBodyRootsPrepareInside(loop);
    assert.equal(reads(), 2 * loop.length);

    // Points off the edges, inside, in the notch, past both station ends,
    // past both phase ends and one turn away.
    const stations: number[] = [-3, 2.5, 7.5, 12.5, 17.5, 25];
    const phases: number[] = [-0.5, 0.5, 1.5, 2.5, Math.PI, 0.5 + 2 * Math.PI, 1.5 - 2 * Math.PI];
    const cells: [number, number][] = stations.flatMap((s: number): [number, number][] =>
      phases.map((t: number): [number, number] => [s, t]),
    );
    let hits: number = 0;
    for (const [s, t] of [...cells, ...[...cells].reverse()]) {
      const answer: boolean = inside(s, t);
      assert.equal(answer, expected(s, t), `cell ${s}, ${t}`);
      if (answer) ++hits;
    }
    // Arm and stem: 4 stations by 2 phase branches below 1, 2 above.
    assert.equal(hits, 2 * (4 * 2 + 2 * 2));
    assert.equal(reads(), 2 * loop.length);

    // Moving a corner after preparation leaves the prepared query alone; a
    // query prepared on the moved corner closes the notch.
    plain[3]![0] = 20;
    plain[4]![0] = 20;
    assert.equal(inside(15, 1.5), false);
    assert.equal(inside(5, 1.5), true);
    assert.equal(reads(), 2 * loop.length);
    assert.equal(humanBodyRootsPrepareInside(loop)(15, 1.5), true);
  });
});
