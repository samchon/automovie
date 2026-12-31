import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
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
      // Lower-priority wish on each tied moment stays secondary to the layer-1 base wish.
      rows.push({ ...row(durationId++, 0, tIndex, 0, 99, 99), layer: 2 });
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

  const duration = (
    from: number,
    to: number,
    least: number,
    most: number,
    extra: Partial<IAutoMovieResolvedDuration> = {},
  ): IAutoMovieResolvedDuration => ({
    from,
    to,
    least,
    most,
    prefers: null,
    statement: null,
    limit: null,
    ...extra,
  });

  const solvePublic = (
    moments: readonly IAutoMovieResolvedMoment[],
    durations: readonly IAutoMovieResolvedDuration[],
    tolerance = 1e-3,
  ) =>
    AutoMovieKinematicsMomentTimes.solve({
      moments,
      durations,
      events: [],
      wanted: [],
      cuts: [],
      tolerance,
    });

  test("retains share equations for early shares before the start", (): void => {
    const withChild = solvePublic(
      [moment(0), moment(4), moment(-2), share(2, 0, 0.5), share(3, 1, 0.5)],
      [],
    );
    assert.equal(withChild.success, false);
    assert.ok(withChild.errors.length > 0, "stated -2 s keeps its finding");
    near(withChild.value.seconds[2]!, -2, "stated early");
    near(withChild.value.seconds[3]!, -1, "early midpoint");
    near(withChild.value.seconds[4]!, 1.5, "child of early midpoint");

    const alone = solvePublic(
      [moment(0), moment(4), moment(-2), share(2, 0, 0.5)],
      [],
    );
    assert.equal(alone.success, false);
    near(alone.value.seconds[3]!, -1, "early midpoint alone");
  });

  test("solves coupled share inequalities without provisional cap rejection across permuted orders", (): void => {
    // 0=0, 1=10, A=2, C=3, S=share(0,A,0.5), T=share(0,C,0.5), X=T
    // A>=1, C>=2, S>=1, X-A>=2 => feasible A=2, C=8, S=1, T=4, X=4.
    const checkOrder = (perm: readonly number[], reverseDurations: boolean): void => {
      const inv: number[] = [];
      perm.forEach((orig, idx) => { inv[orig] = idx; });
      const origMoments: readonly IAutoMovieResolvedMoment[] = [
        moment(0),
        moment(10),
        moment(), // 2: A
        moment(), // 3: C
        share(0, 2, 0.5), // 4: S
        share(0, 3, 0.5), // 5: T
        moment(), // 6: X
      ];
      const moments = perm.map((orig) => {
        const one = origMoments[orig]!;
        return one.between === null
          ? one
          : share(inv[one.between.from]!, inv[one.between.to]!, one.between.share);
      });
      const baseDurations: readonly IAutoMovieResolvedDuration[] = [
        duration(inv[0]!, inv[2]!, 1, Infinity),
        duration(inv[0]!, inv[3]!, 2, Infinity),
        duration(inv[0]!, inv[4]!, 1, Infinity),
        duration(inv[5]!, inv[6]!, 0, 0),
        duration(inv[2]!, inv[6]!, 2, Infinity),
        duration(inv[2]!, inv[1]!, 0, Infinity),
        duration(inv[3]!, inv[1]!, 0, Infinity),
        duration(inv[6]!, inv[1]!, 0, Infinity),
      ];
      const durations = reverseDurations ? [...baseDurations].reverse() : baseDurations;
      const result = solvePublic(moments, durations);
      assert.equal(result.success, true, JSON.stringify(result));
      assert.deepEqual([...result.value.unmet], []);
      near(result.value.seconds[inv[2]!]!, 2, "A");
      near(result.value.seconds[inv[3]!]!, 8, "C");
      near(result.value.seconds[inv[4]!]!, 1, "S");
      near(result.value.seconds[inv[5]!]!, 4, "T");
      near(result.value.seconds[inv[6]!]!, 4, "X");
    };
    checkOrder([0, 1, 2, 3, 4, 5, 6], false);
    checkOrder([0, 1, 2, 3, 4, 5, 6], true);
    checkOrder([0, 1, 6, 4, 3, 5, 2], false);
    checkOrder([0, 1, 6, 4, 3, 5, 2], true);

    // Positive control: end=7 makes C>=8 truly infeasible -> conflict finding.
    const infeasible = solvePublic(
      [moment(0), moment(7), moment(), moment(), share(0, 2, 0.5), share(0, 3, 0.5), moment()],
      [
        duration(0, 2, 1, Infinity),
        duration(0, 3, 2, Infinity),
        duration(0, 4, 1, Infinity),
        duration(5, 6, 0, 0),
        duration(2, 6, 2, Infinity),
        duration(3, 1, 0, Infinity),
      ],
    );
    assert.equal(infeasible.success, false);
  });

  test("preserves multi-edge tolerance, conflict contributors and rig priority on competing share ties", (): void => {
    const moments: readonly IAutoMovieResolvedMoment[] = [
      moment(0),
      moment(2),
      share(0, 1, 0.5), // 2: S = 1
      moment(), // 3: X
    ];
    // Tolerance 0.001 allows X = 1.00075 (within 0.00075 <= 0.001 of both 0 and 0.0015).
    for (const reverse of [false, true]) {
      const ties = [
        duration(2, 3, 0, 0),
        duration(2, 3, 0.0015, 0.0015),
      ];
      const result = solvePublic(moments, reverse ? ties.reverse() : ties, 0.001);
      assert.equal(result.success, true, JSON.stringify(result));
      assert.deepEqual([...result.value.unmet], []);
      near(result.value.seconds[3]!, 1.00075, "X midpoint within tolerance", 1e-6);
    }

    // Genuine contradiction (0 vs 1): first tie is a rig limit, second is authored -> rig limit yields ahead of authored row in both orders.
    const rigLimit: IAutoMovieResolvedDuration["limit"] = {
      type: "limit",
      body: "arm",
      part: "elbow",
      field: "speed",
      limit: { value: 1, unit: "deg/s" },
    };
    for (const reverse of [false, true]) {
      const rigTie = duration(2, 3, 0, 0, { limit: rigLimit });
      const authoredTie = duration(2, 3, 1, 1, { statement: { path: ["act"], passes: [] } });
      const durations = reverse ? [authoredTie, rigTie] : [rigTie, authoredTie];
      const rigIndex = reverse ? 1 : 0;
      const result = solvePublic(moments, durations, 0.001);
      assert.equal(result.success, false);
      assert.equal(result.errors[0]?.kind, "conflict");
      // Rig limit yields ahead of authored duration regardless of row order, and both contributors appear in the finding.
      assert.deepEqual([...result.value.unmet], [rigIndex]);
      assert.ok(result.errors[0]!.reason.includes("act"), result.errors[0]!.reason);
      near(result.value.seconds[3]!, 2, "authored tie holds X at S+1");
    }
  });

  test("honors reachable preferences on shares and tied endpoints under proportional weighting", (): void => {
    // 0=0, 1=10, P in [0,10], S=P/2, X=S, 0->X prefers 3 => P=6, S=3, X=3 with zero missed preferences.
    const result = solvePublic(
      [moment(0), moment(10), moment(), share(0, 2, 0.5), moment()],
      [
        duration(0, 2, 0, 10),
        duration(3, 4, 0, 0),
        duration(0, 4, 0, 10, { prefers: 3 }),
      ],
    );
    assert.equal(result.success, true, JSON.stringify(result));
    assert.deepEqual(result.value.missed, []);
    near(result.value.seconds[2]!, 6, "P");
    near(result.value.seconds[3]!, 3, "S");
    near(result.value.seconds[4]!, 3, "X");

    // Independent proportional compromise: 0->P prefers 4 and 0->S prefers 4 (S=P/2) in the same layer
    // => |P-4|/4 = |P/2-4|/4 => P = 16/3, S = 8/3.
    const balance = solvePublic(
      [moment(0), moment(10), moment(), share(0, 2, 0.5)],
      [
        duration(0, 2, 0, 10, { prefers: 4 }),
        duration(0, 3, 0, 10, { prefers: 4 }),
      ],
    );
    assert.equal(balance.success, true, JSON.stringify(balance));
    near(balance.value.seconds[2]!, 16 / 3, "balanced P");
    near(balance.value.seconds[3]!, 8 / 3, "balanced S");
  });

  test("scales linearly across cyclic share-parent pairs, nested midpoints and stars while guarding self-cycles", (): void => {
    const runPairs = (n: number): number => {
      let rowReads = 0;
      const moments: IAutoMovieResolvedMoment[] = [moment(0), moment(10)];
      const rows: IMomentRow[] = [];
      const trackRow = (base: IMomentRow): IMomentRow => ({
        ...base,
        get from() {
          ++rowReads;
          return base.from;
        },
      });
      let d = 0;
      for (let i = 0; i < n; ++i) {
        const p = moments.length;
        const s = p + 1;
        moments.push(moment(), share(0, p, 0.5));
        rows.push(trackRow(row(d++, 0, p, 0, 10)), trackRow(row(d++, s, p, 0, 0)));
      }
      const answer = solveShares(networkOf(moments, rows), moments);
      assert.equal(answer.type, "found");
      assert.equal(answer.settled, true);
      for (let i = 0; i < n; ++i) near(answer.seconds[2 + 2 * i]!, 0, `pair ${i}`);
      return rowReads;
    };
    const r16 = runPairs(16);
    const r32 = runPairs(32);
    assert.ok(r32 > r16 && r32 <= 2.2 * r16, `expected linear scaling on cyclic pairs, got ${r16} -> ${r32}`);

    // Nested midpoints with fresh bases at each step settle cleanly at N and 2N.
    for (const depth of [8, 16]) {
      const moments: IAutoMovieResolvedMoment[] = [moment(0), moment(20)];
      const rows: IMomentRow[] = [];
      let prev = 0;
      let d = 0;
      for (let i = 0; i < depth; ++i) {
        const base = moments.length;
        const mid = base + 1;
        moments.push(moment(), share(prev, base, 0.5));
        rows.push(row(d++, 0, base, 2, 2));
        prev = mid;
      }
      const answer = solveShares(networkOf(moments, rows), moments);
      assert.equal(answer.type, "found");
      assert.equal(answer.settled, true);
      const expected = 2 * (1 - 1 / (1 << depth));
      near(answer.seconds[prev]!, expected, `nested midpoint depth ${depth}`);
    }

    // Valid offset cycle: S = P/2, P - S = 1 => P = 2, S = 1.
    const offsetCycle = solvePublic(
      [moment(0), moment(10), moment(), share(0, 2, 0.5)],
      [duration(0, 2, 0, 10), duration(3, 2, 1, 1)],
    );
    assert.equal(offsetCycle.success, true, JSON.stringify(offsetCycle));
    near(offsetCycle.value.seconds[2]!, 2, "offset cycle P");
    near(offsetCycle.value.seconds[3]!, 1, "offset cycle S");

    // Conflicting cycle control: S = P/2, P - S = 1 and P - S = 3 => conflict.
    const conflictCycle = solvePublic(
      [moment(0), moment(10), moment(), share(0, 2, 0.5)],
      [duration(0, 2, 0, 10), duration(3, 2, 1, 1), duration(3, 2, 3, 3)],
    );
    assert.equal(conflictCycle.success, false);

    // Malformed direct-input self-cycle S = midpoint(0, S) terminates cleanly without stalling.
    const selfMoments: readonly IAutoMovieResolvedMoment[] = [
      moment(0),
      moment(4),
      share(0, 2, 0.5),
    ];
    const selfAnswer = solveShares(networkOf(selfMoments, []), selfMoments);
    assert.equal(selfAnswer.type, "found");
  });
});
