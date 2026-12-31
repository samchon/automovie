import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readMassWay } from "./readMassWay";
import { solveLeanGains } from "./solveLeanGains";
import { solveMassLean } from "./solveMassLean";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Independent reference using `solveMassLean` and explicit Picard iteration. */
function referenceGains(props: solveLeanGains.IProps): readonly number[][] {
  const { intervals, moving, wished, since, over, pace, near, close, closes, felt: feltSpan, again, faint } = props;
  const gains: number[][] = wished.map(() => []);
  let lower = 0;
  let upper = 0;
  for (let node = 0; node < moving.length; node += 3) {
    const unit = (one: number): IAutoMovieVector3 => (one < node ? NONE : (AXES[one - node] ?? NONE));
    const farthest = moving[Math.min(node + 3, moving.length) - 1]!.phase;
    while (lower < intervals.length && intervals[lower]!.to < moving[node]!.phase - feltSpan) ++lower;
    while (upper < intervals.length && intervals[upper]!.from <= farthest + feltSpan) ++upper;
    const felt = intervals.slice(lower, upper);
    const begins = felt[0]!.begin;
    const last = felt[felt.length - 1]!;
    const ends = last.begin + last.seconds;
    const lifts: ({ readonly node: readonly [IAutoMovieVector3, IAutoMovieVector3]; readonly changes: readonly number[] } | null)[] = [];
    const basePieces = felt.map((item) => {
      if (!item.hasLoad) {
        lifts.push(null);
        return { seconds: item.seconds, speed: item.speed, kept: item.kept, shift: NONE, load: null };
      }
      const rate = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(unit(item.node1), unit(item.node0)), 1 / item.spanSeconds);
      const place = AutoMovieGeometryVector3.addScaled(unit(item.node0), rate, item.begin - item.spanBegin);
      lifts.push(item.changes ? { node: [place, rate], changes: item.changes } : null);
      return { seconds: item.seconds, speed: item.speed, kept: item.kept, shift: NONE, load: [place, rate, NONE] as const };
    });
    const terminal = closes && ends >= over - near ? unit(last.node1) : NONE;
    const varies = lifts.some((one) => one !== null);
    let led: Parameters<typeof solveMassLean>[0] = basePieces;
    let written = solveMassLean(led, NONE, terminal);
    for (let round = 0; varies && round < again; ++round) {
      const before = written;
      led = basePieces.map((piece, index) => {
        const lift = lifts[index]!;
        if (!lift || !piece.load) return piece;
        const [one, middle, other] = lift.changes.map((change, half) => {
          const at = (half * piece.seconds) / 2;
          return AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.addScaled(lift.node[0], lift.node[1], at), before[index]!(at).place), change);
        });
        const bend = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.add(one!, other!), middle!, -2);
        return {
          ...piece,
          load: [
            AutoMovieGeometryVector3.add(piece.load[0], one!),
            AutoMovieGeometryVector3.addScaled(piece.load[1], AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.subtract(other!, one!), AutoMovieGeometryVector3.scale(bend, 2)), 1 / piece.seconds),
            AutoMovieGeometryVector3.addScaled(piece.load[2], bend, 2 / (piece.seconds * piece.seconds)),
          ] as const,
        };
      });
      written = solveMassLean(led, NONE, terminal);
      let settled = true;
      for (let index = 0; index < basePieces.length; ++index) {
        if (!lifts[index] || !basePieces[index]!.load) continue;
        const s = basePieces[index]!.seconds;
        if (
          AutoMovieGeometryVector3.distance(written[index]!(0).place, before[index]!(0).place) > close / 4 ||
          AutoMovieGeometryVector3.distance(written[index]!(s / 2).place, before[index]!(s / 2).place) > close / 4 ||
          AutoMovieGeometryVector3.distance(written[index]!(s).place, before[index]!(s).place) > close / 4
        ) {
          settled = false;
          break;
        }
      }
      if (settled) break;
    }
    const ledWay = written.map((read, index) => ({ begin: felt[index]!.begin, read }));
    for (const [row, { second }] of wished.entries()) {
      const at = second ?? since;
      const { x, y, z } = at < begins || at > ends + near
        ? NONE
        : second === null
          ? AutoMovieGeometryVector3.scale(ledWay[0]!.read(0).rate, 1 / pace)
          : readMassWay(ledWay, second, "left").place;
      gains[row]!.push(
        ...[x, y, z].slice(0, moving.length - node).map((g) => (Math.abs(g) < faint ? 0 : g)),
      );
    }
  }
  return gains;
}

describe("solveLeanGains", (): void => {
  test.each([-8, 8])("a pressure window entirely outside the pieces at phase %s has zero gain", (phase) => {
    const props: solveLeanGains.IProps = {
      intervals: [{
        begin: 0, seconds: 1, kept: 1, hasLoad: true, spanBegin: 0, spanSeconds: 1,
        node0: 0, node1: 1, from: 0, to: 1, changes: undefined,
        get speed(): number { return assert.fail("an empty window has no flow to prepare"); },
      }],
      moving: Array.from({ length: 5 }, () => ({ phase })),
      wished: [{ second: null }, { second: 1 }], since: 0, over: 1,
      pace: 1, near: 1e-12, close: 1e-6, closes: true, felt: 1, again: 8, faint: 1e-6,
    };
    assert.deepEqual(solveLeanGains(props), [Array(5).fill(0), Array(5).fill(0)]);
  });

  test.each([12, 24])("only prepares the two end windows of %i pressure pieces", (count) => {
    const reads = new Uint32Array(count);
    const intervals: solveLeanGains.IInterval[] = Array.from({ length: count }, (_, i) => ({
      begin: i, seconds: 1, kept: 1, hasLoad: true, spanBegin: i, spanSeconds: 1,
      node0: i, node1: i + 1, from: i, to: i + 1, changes: undefined,
      get speed() {
        reads[i] = reads[i]! + 1;
        return 1;
      },
    }));
    const props: solveLeanGains.IProps = {
      intervals, moving: Array.from({ length: count + 1 }, (_, phase) => ({ phase })),
      wished: [{ second: null }, { second: count }], since: 0, over: count,
      pace: 1, near: 1e-12, close: 1e-6, closes: true, felt: 1, again: 8, faint: 1e-6,
    };
    const actual = solveLeanGains(props);
    // One phase on either side of the first three nodes and the final two batches.
    assert.ok(reads[0]! > 0 && reads[count - 1]! > 0);
    assert.ok(reads.slice(4, count - 5).every((n) => n === 0));
    assert.deepEqual(actual, referenceGains(props));
    const middle = { ...props, wished: [{ second: count / 2 }] };
    reads.fill(0);
    const changed = solveLeanGains(middle);
    assert.ok(reads[count / 2]! > 0);
    assert.deepEqual(changed, referenceGains(middle));
    assert.deepEqual(solveLeanGains(props), actual);
  });

  test.each([12, 24])("indexes unordered wishes once across %i advancing windows", (count) => {
    const intervals = Array.from({ length: count }, (_, i) => ({
      begin: i, seconds: 1, speed: 1, kept: 1, hasLoad: true, spanBegin: i, spanSeconds: 1,
      node0: i, node1: i + 1, from: i, to: i + 1, changes: undefined,
    }));
    const times = [count, null, ...intervals.map(({ begin }) => count - begin - 0.5), 0];
    const props = {
      intervals, moving: Array.from({ length: count + 1 }, (_, phase) => ({ phase })),
      wished: times.map((second) => ({ second })), since: 0, over: count,
      pace: 1, near: 1e-12, close: 1e-6, closes: true, felt: 1, again: 8, faint: 1e-6,
    };
    const expected = referenceGains(props);
    let reads = 0;
    const rows = solveLeanGains({
      ...props, sparse: true,
      wished: times.map((time) => ({ get second() { ++reads; return time; } })),
    });
    assert.equal(reads, times.length);
    for (const [index, row] of rows.entries()) {
      assert.ok(row.size < count);
      assert.deepEqual(props.moving.map((_, node) => row.get(node) ?? 0), expected[index]);
    }
  });

  test("matches reference solveMassLean Picard gains across short, long, lifted, flight, join, and windowed spans", (): void => {
    const moving = [
      { phase: 0 },
      { phase: 0.6 },
      { phase: 1.5 },
      { phase: 2.1 },
      { phase: 14.2 },
      { phase: 15.0 },
      { phase: 15.9 },
    ];
    // Mix short (wT <= 1), long (wT > 1), lifted (Picard), flight (!hasLoad), mass join (kept < 1), and a >FELT phase jump.
    const intervals: solveLeanGains.IInterval[] = [
      { begin: 0.0, seconds: 0.1, speed: 3.1, kept: 1, hasLoad: true, spanBegin: 0.0, spanSeconds: 0.2, node0: 0, node1: 1, from: 0, to: 0.6, changes: [-0.15, 0.02, 0.18] },
      { begin: 0.1, seconds: 0.1, speed: 3.1, kept: 1, hasLoad: true, spanBegin: 0.0, spanSeconds: 0.2, node0: 0, node1: 1, from: 0, to: 0.6, changes: [0.18, 0.05, -0.08] },
      { begin: 0.2, seconds: 0.5, speed: 3.2, kept: 1, hasLoad: true, spanBegin: 0.2, spanSeconds: 0.5, node0: 1, node1: 2, from: 0.6, to: 1.5, changes: [-0.2, 0.0, 0.25] },
      { begin: 0.7, seconds: 0.2, speed: 1.0, kept: 1, hasLoad: false, spanBegin: 0.7, spanSeconds: 0.2, node0: -1, node1: -1, from: 1.5, to: 1.5, changes: undefined },
      { begin: 0.9, seconds: 0.15, speed: 3.0, kept: 0.75, hasLoad: true, spanBegin: 0.9, spanSeconds: 0.3, node0: 2, node1: 3, from: 1.5, to: 2.1, changes: [0.1, -0.05, -0.15] },
      { begin: 1.05, seconds: 0.15, speed: 3.0, kept: 1, hasLoad: true, spanBegin: 0.9, spanSeconds: 0.3, node0: 2, node1: 3, from: 1.5, to: 2.1, changes: undefined },
      { begin: 1.2, seconds: 4.0, speed: 3.025, kept: 1, hasLoad: true, spanBegin: 1.2, spanSeconds: 4.0, node0: 3, node1: 4, from: 2.1, to: 14.2, changes: undefined },
      { begin: 5.2, seconds: 0.25, speed: 3.2, kept: 1, hasLoad: true, spanBegin: 5.2, spanSeconds: 0.25, node0: 4, node1: 5, from: 14.2, to: 15.0, changes: [-0.1, 0.04, 0.12] },
      { begin: 5.45, seconds: 0.4, speed: 3.2, kept: 1, hasLoad: true, spanBegin: 5.45, spanSeconds: 0.4, node0: 5, node1: 6, from: 15.0, to: 15.9, changes: [0.05, -0.02, -0.09] },
    ];
    const wished = [
      { second: null },
      { second: 0.0 },
      { second: 0.15 },
      { second: 0.45 },
      { second: 0.8 },
      { second: 1.0 },
      { second: 5.3 },
      { second: 5.85 },
    ];
    for (const closes of [false, true]) {
      const props: solveLeanGains.IProps = {
        intervals,
        moving,
        wished,
        since: 0,
        over: 5.85,
        pace: 3.1,
        near: 1e-12,
        close: 1e-6,
        closes,
        felt: 12,
        again: 8,
        faint: 1e-6,
      };
      const actual = solveLeanGains(props);
      const expected = referenceGains(props);
      // A last-bit change in a gain can select a different pressure correction at the next pass.
      assert.deepEqual(actual, expected, "The batched solve preserves the vector recurrence");
      assert.equal(actual.length, expected.length);
      for (let r = 0; r < expected.length; ++r) {
        assert.equal(actual[r]!.length, expected[r]!.length);
        for (let c = 0; c < expected[r]!.length; ++c) {
          assert.ok(
            Math.abs(actual[r]![c]! - expected[r]![c]!) <= 1e-12,
            `closes=${closes} row=${r} col=${c}: actual=${actual[r]![c]} expected=${expected[r]![c]}`,
          );
        }
      }
    }
  });
});
