import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame, IAutoMovieHumanFootToeLines } from "@automovie/interface";

import { humanFootFrameOf } from "../../foot/foot-frame/humanFootFrameOf";
import { humanFootToeLinesOf } from "./humanFootToeLinesOf";

const TOLERANCE: number = 1e-9;

/** Share of a toe's line at which its distal pad rests, as the function documents. */
const PAD: number = 0.8;

describe("humanFootToeLinesOf", () => {
  const frame: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({ length: 260, breadth: 100, ankle: 70 });
  const heads: AutoMovieVector3Tuple[] = [0, 1, 2, 3, 4].map(
    (k: number): AutoMovieVector3Tuple => frame.at(0.74 - 0.03 * k, 0.15 + 0.17 * k, 22 - 2 * k),
  );

  test("a single measured pad changes only that ray's resting height", (): void => {
    const revised: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({
      length: 260, breadth: 100, ankle: 70,
      toeProfiles: { 1: { pulp: { height: 0, width: 1, length: 1 } } },
    });
    const before: IAutoMovieHumanFootToeLines.ILine[] = humanFootToeLinesOf(frame, heads);
    const after: IAutoMovieHumanFootToeLines.ILine[] = humanFootToeLinesOf(revised, heads);
    assert.ok(pad(after[1]!) < pad(before[1]!));
    for (const index of [0, 2, 3, 4])
      assert.deepEqual(after[index], before[index]);
  });

  test("rests each distal pad above the floor at the same height whatever the head's height", () => {
    // The tip is chosen so the line's pad share stands at the pad's plantar
    // depth plus its clearance; raising a head leaves that height alone.
    const raised: AutoMovieVector3Tuple[] = heads.map(
      (h: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [h[0], h[1] + 10, h[2]],
    );
    const low: number[] = humanFootToeLinesOf(frame, heads).map(pad);
    const high: number[] = humanFootToeLinesOf(frame, raised).map(pad);
    assert.equal(low.length, 5);
    low.forEach((a: number, k: number): void => {
      assert.ok(a > 0.5, `${k}: ${a}`);
      assert.ok(Math.abs(a - (high[k] ?? Number.NaN)) <= TOLERANCE, `${k}: ${a} vs ${high[k]}`);
    });
  });
});

function pad(line: IAutoMovieHumanFootToeLines.ILine): number {
  return line.head[1] + PAD * (line.tip[1] - line.head[1]);
}
