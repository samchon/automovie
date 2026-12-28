import type { IAutoMovieResolvedMoment } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMomentNetwork } from "./IMomentNetwork";
import type { IMomentRow } from "./IMomentRow";
import { solveShares } from "./solveShares";

const moment = (second: number | null = null): IAutoMovieResolvedMoment => ({
  statement: null,
  side: "at",
  second,
  between: null,
  shift: 0,
});

const share = (from: number, to: number, at: number): IAutoMovieResolvedMoment => ({
  ...moment(),
  between: { from, to, share: at },
});

const row = (
  duration: number,
  from: number,
  to: number,
  least: number,
  most: number,
  wish?: number,
): IMomentRow => ({
  duration,
  from,
  to,
  least,
  most,
  own: true,
  layer: wish === undefined ? 0 : 1,
  wish: wish ?? 0,
  target: wish ?? 0,
  weight: wish === undefined ? 0 : 1,
});

const networkOf = (
  moments: readonly IAutoMovieResolvedMoment[],
  rows: readonly IMomentRow[],
): IMomentNetwork => ({
  rows,
  seconds: moments.map(({ second }) => second),
  never: moments.map(() => false),
  floor: 0,
  early: new Set(),
  proved: false,
  tolerance: 1e-3,
  slack: 1e-9,
});

const near = (actual: number, expected: number, label: string, tolerance = 1e-6): void => {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: expected ${expected}, got ${actual}`,
  );
};

describe("solveShares exact equality propagation across nested shares", (): void => {
  test("resolves two linked share equalities with a 0.001 path minimum, shifted origin and reordered declarations", (): void => {
    const check = (origin: number, reverseRows: boolean): void => {
      // Exact historical network from share-review-engine-d.md:
      // 0: begin = origin
      // 1: stageEnd = origin + 5
      // 2: pass0End (begin -> pass0End = 2.2..2.2)
      // 3: pass1End (pass0End -> pass1End = 2.2..2.2)
      // 4: foot1End = between(2, 3, 0.5) -> origin + 3.3
      // 5: end (between === null), tied 0..0 to foot1End
      // 6: m_share0 = between(0, 5, 2/3) -> origin + 2.2
      // 7: firstPass (between === null), tied 0..0 to m_share0
      // 8: quarter = between(0, 7, 0.25) -> origin + 0.55
      // 9: half = between(0, 7, 0.5) -> origin + 1.1
      const moments: readonly IAutoMovieResolvedMoment[] = [
        moment(origin),
        moment(origin + 5),
        moment(),
        moment(),
        share(2, 3, 0.5),
        moment(),
        share(0, 5, 2 / 3),
        moment(),
        share(0, 7, 0.25),
        share(0, 7, 0.5),
      ];
      const baseRows: readonly IMomentRow[] = [
        row(0, 0, 2, 2.2, 2.2),
        row(1, 2, 3, 2.2, 2.2),
        row(2, 4, 5, 0, 0),
        row(3, 6, 7, 0, 0),
        row(4, 0, 7, 0, Infinity),
        row(5, 7, 5, 0.001, Infinity),
        row(6, 5, 1, 0, Infinity),
      ];
      const rows = reverseRows ? [...baseRows].reverse() : baseRows;
      const answer = solveShares(networkOf(moments, rows), moments);
      assert.equal(answer.type, "found");
      assert.equal(answer.settled, true);
      near(answer.seconds[4]!, origin + 3.3, "foot1End");
      near(answer.seconds[5]!, origin + 3.3, "end");
      near(answer.seconds[6]!, origin + 2.2, "m_share0");
      near(answer.seconds[7]!, origin + 2.2, "firstPass");
      near(answer.seconds[8]!, origin + 0.55, "quarter");
      near(answer.seconds[9]!, origin + 1.1, "half");
      // Both original equality residuals hold within machine precision.
      near(answer.seconds[5]! - answer.seconds[4]!, 0, "end - foot1End residual", 1e-9);
      near(answer.seconds[7]! - answer.seconds[6]!, 0, "firstPass - m_share0 residual", 1e-9);
    };
    check(0, false);
    check(0, true);
    check(1.5, false);
    check(1.5, true);
  });

  test("resolves a pass-edge equality chain with non-zero offset and nested shares without residual error", (): void => {
    // Models Locomotion.manner: foot1Start = between(0, pass0End, 0.5),
    // foot1Passed = foot1Start + P, stepsEnd = foot1Passed + 0, actsEnd = stepsEnd + 0,
    // with nested shares between(0, actsEnd, 0.25/1.5) and (0.5/1.5) and a late wish on actsEnd.
    const period = 2.0521427884920703;
    const moments: readonly IAutoMovieResolvedMoment[] = [
      moment(0),
      moment(3.5),
      moment(), // 2: pass0End
      share(0, 2, 0.5), // 3: foot1Start = 0.5 * P
      moment(), // 4: foot1Passed = 1.5 * P
      moment(), // 5: acts/way/steps/end
      moment(), // 6: acts/end
      share(0, 6, 0.25 / 1.5), // 7: quarter pass
      share(0, 6, 0.5 / 1.5), // 8: half pass
    ];
    const rows: readonly IMomentRow[] = [
      row(0, 0, 2, period, period),
      row(1, 3, 4, period, period),
      row(2, 4, 5, 0, 0),
      row(3, 5, 6, 0, 0),
      row(4, 6, 1, 0, Infinity),
      row(5, 0, 6, 0, 3.5, 3.375),
    ];
    const answer = solveShares(networkOf(moments, rows), moments);
    assert.equal(answer.type, "found");
    assert.equal(answer.settled, true);
    near(answer.seconds[2]!, period, "pass0End");
    near(answer.seconds[3]!, 0.5 * period, "foot1Start");
    near(answer.seconds[4]!, 1.5 * period, "foot1Passed");
    near(answer.seconds[5]!, 1.5 * period, "stepsEnd");
    near(answer.seconds[6]!, 1.5 * period, "actsEnd");
    near(answer.seconds[7]!, 0.25 * period, "quarter");
    near(answer.seconds[8]!, 0.5 * period, "half");
  });

  test.each([8, 16])("scales linearly across %i alternating shares and bidirectional fixed-offset ties with positive controls", (count): void => {
    let betweenReads = 0;
    const tracked = (base: IAutoMovieResolvedMoment): IAutoMovieResolvedMoment => ({
      statement: base.statement,
      side: base.side,
      second: base.second,
      shift: base.shift,
      get between() {
        ++betweenReads;
        return base.between;
      },
    });
    // 0: start = 0, 1: stageEnd = 100, 2: baseEnd (open, starts at 8.0)
    const moments: IAutoMovieResolvedMoment[] = [
      tracked(moment(0)),
      tracked(moment(100)),
      tracked(moment()),
    ];
    const rows: IMomentRow[] = [
      row(0, 0, 2, 0, Infinity, 8),
      row(1, 2, 1, 0, Infinity),
    ];
    let anchor = 2;
    let expected = 8;
    let durationId = 2;
    for (let i = 0; i < count; ++i) {
      const sIndex = moments.length;
      moments.push(tracked(share(0, anchor, 0.9)));
      const tIndex = moments.length;
      moments.push(tracked(moment()));
      const delta = 0.25;
      // Alternate tie direction (s -> t with +delta, and t -> s with -delta).
      if (i % 2 === 0) rows.push(row(durationId++, sIndex, tIndex, delta, delta));
      else rows.push(row(durationId++, tIndex, sIndex, -delta, -delta));
      // Late wish tries to pull each tied moment away from its affine value.
      rows.push(row(durationId++, 0, tIndex, 0, 99, 99));
      expected = 0.9 * expected + delta;
      anchor = tIndex;
    }

    const answer = solveShares(networkOf(moments, rows), moments);
    assert.equal(answer.type, "found");
    assert.equal(answer.settled, true);
    near(answer.seconds[2]!, 8, "baseEnd");
    near(answer.seconds[anchor]!, expected, "final tied share");
    // Linear work bound on between reads across the chain.
    assert.ok(betweenReads <= 6 * moments.length, `expected linear between reads, got ${betweenReads} for ${moments.length} moments`);

    // Positive control 1: a hard lower bound on the final tied moment stretches baseEnd in ROUNDS=1.
    const stretched = solveShares(
      networkOf(moments, [...rows, row(durationId++, 0, anchor, expected + 0.125, Infinity)]),
      moments,
    );
    assert.equal(stretched.type, "found");
    assert.equal(stretched.settled, true);
    assert.ok(stretched.seconds[2]! > 8 + 1e-3, `expected baseEnd to stretch, got ${stretched.seconds[2]}`);
    near(stretched.seconds[anchor]!, expected + 0.125, "stretched final tied share");

    // Positive control 2: contradictory equalities on the same tied pair produce an exact ring.
    const conflict = solveShares(
      networkOf(moments, [...rows, row(durationId++, 3, 4, 2, 2)]),
      moments,
    );
    assert.equal(conflict.type, "ring");
  });

  test("breaks a cyclic equality back to a share parent cleanly without stalling", (): void => {
    // s = between(0, end, 0.5), s <-> v (0..0), v <-> end (0..0) => end = 0, s = 0, v = 0.
    const moments: readonly IAutoMovieResolvedMoment[] = [
      moment(0),
      moment(10),
      moment(), // 2: end
      share(0, 2, 0.5), // 3: s
      moment(), // 4: v
    ];
    const rows: readonly IMomentRow[] = [
      row(0, 0, 2, 0, 10, 4),
      row(1, 3, 4, 0, 0),
      row(2, 4, 2, 0, 0),
    ];
    const answer = solveShares(networkOf(moments, rows), moments);
    assert.equal(answer.type, "found");
    assert.equal(answer.settled, true);
    near(answer.seconds[2]!, 0, "end");
    near(answer.seconds[3]!, 0, "s");
    near(answer.seconds[4]!, 0, "v");
  });
});
