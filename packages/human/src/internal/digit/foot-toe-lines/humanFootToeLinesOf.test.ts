import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame, IAutoMovieHumanFootToeLines } from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanFootFrameOf } from "../../foot/foot-frame/humanFootFrameOf";
import { humanFootToeLinesOf } from "./humanFootToeLinesOf";

const TOLERANCE: number = 1e-9;

/** Share of a toe's line at which an observed distal pad rests, as the function documents. */
const PAD: number = 0.8;

function rest(line: IAutoMovieHumanFootToeLines.ILine): number {
  return line.head[1] + PAD * (line.tip[1] - line.head[1]);
}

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
    const full: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({
      length: 260, breadth: 100, ankle: 70,
      toeProfiles: { 1: {} },
    });
    const before: IAutoMovieHumanFootToeLines.ILine[] = humanFootToeLinesOf(full, heads);
    const after: IAutoMovieHumanFootToeLines.ILine[] = humanFootToeLinesOf(revised, heads);
    assert.ok(rest(after[1]!) < rest(before[1]!));
    for (const index of [0, 2, 3, 4])
      assert.deepEqual(after[index], before[index]);
  });

  test("rests an observed distal pad above the floor at the same height whatever the head's height", () => {
    const observed: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({
      length: 260, breadth: 100, ankle: 70,
      toeProfiles: { 0: {}, 1: {}, 2: {}, 3: {}, 4: {} },
    });
    const raised: AutoMovieVector3Tuple[] = heads.map(
      (h: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [h[0], h[1] + 10, h[2]],
    );
    const low: number[] = humanFootToeLinesOf(observed, heads).map(rest);
    const high: number[] = humanFootToeLinesOf(observed, raised).map(rest);
    low.forEach((a: number, k: number): void => {
      assert.ok(a > 0.5, `${k}: ${a}`);
      assert.ok(Math.abs(a - (high[k] ?? Number.NaN)) <= TOLERANCE, `${k}: ${a} vs ${high[k]}`);
    });
  });

  test("refuses an observed taper that is not a span", () => {
    const broken: IAutoMovieHumanFootFrame.IFrame = humanFootFrameOf({
      length: 260, breadth: 100, ankle: 70,
      toeProfiles: { 2: { knots: [] as unknown as NonNullable<IAutoMovieHumanFootFrame.IToeProfile["knots"]> } },
    });
    assert.throws(() => humanFootToeLinesOf(broken, heads));
  });

  test("runs each toe's line from its head through its pad's middle to its apex", () => {
    // Raising a head turns the line about the pad's middle, which keeps its height.
    const raised: AutoMovieVector3Tuple[] = heads.map(
      (h: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [h[0], h[1] + 10, h[2]],
    );
    for (const lifted of [heads, raised]) {
      const lines: IAutoMovieHumanFootToeLines.ILine[] = humanFootToeLinesOf(frame, lifted);
      assert.equal(lines.length, 5);
      lines.forEach((line: IAutoMovieHumanFootToeLines.ILine, k: number): void => {
        const toe = HUMAN_FOOT_PRIOR_PRIOR.toes[k]!;
        const apex: AutoMovieVector3Tuple = frame.at(toe.tip[0], toe.tip[1], 0);
        assert.ok(Math.abs(line.tip[0] - apex[0]) <= TOLERANCE && Math.abs(line.tip[2] - apex[2]) <= TOLERANCE, `${k} apex`);
        const pad: AutoMovieVector3Tuple = frame.at(toe.pad[0], toe.pad[1], 0);
        const dx: number = line.tip[0] - line.head[0];
        const dz: number = line.tip[2] - line.head[2];
        const share: number = ((pad[0] - line.head[0]) * dx + (pad[2] - line.head[2]) * dz) / (dx * dx + dz * dz);
        const height: number = line.head[1] + share * (line.tip[1] - line.head[1]);
        assert.ok(Math.abs(height - toe.pad[2] * frame.L) <= TOLERANCE, `${k}: ${height}`);
      });
    }
  });
});
