import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readMassWay } from "./readMassWay";
import { solveLeanGains } from "./solveLeanGains";
import { solveMassLean } from "./solveMassLean";

const NONE: Vector = { x: 0, y: 0, z: 0 };
const AXES: readonly Vector[] = [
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
    const unit = (one: number): Vector => (one < node ? NONE : (AXES[one - node] ?? NONE));
    const farthest = moving[Math.min(node + 3, moving.length) - 1]!.phase;
    while (lower < intervals.length && intervals[lower]!.to < moving[node]!.phase - feltSpan) ++lower;
    while (upper < intervals.length && intervals[upper]!.from <= farthest + feltSpan) ++upper;
    const felt = intervals.slice(lower, upper);
    const begins = felt[0]!.begin;
    const last = felt[felt.length - 1]!;
    const ends = last.begin + last.seconds;
    const lifts: ({ readonly node: readonly [Vector, Vector]; readonly changes: readonly number[] } | null)[] = [];
    const basePieces = felt.map((item) => {
      if (!item.hasLoad) {
        lifts.push(null);
        return { seconds: item.seconds, speed: item.speed, kept: item.kept, shift: NONE, load: null };
      }
      const rate = V.scale(V.subtract(unit(item.node1), unit(item.node0)), 1 / item.spanSeconds);
      const place = V.addScaled(unit(item.node0), rate, item.begin - item.spanBegin);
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
          return V.scale(V.subtract(V.addScaled(lift.node[0], lift.node[1], at), before[index]!(at).place), change);
        });
        const bend = V.addScaled(V.add(one!, other!), middle!, -2);
        return {
          ...piece,
          load: [
            V.add(piece.load[0], one!),
            V.addScaled(piece.load[1], V.subtract(V.subtract(other!, one!), V.scale(bend, 2)), 1 / piece.seconds),
            V.addScaled(piece.load[2], bend, 2 / (piece.seconds * piece.seconds)),
          ] as const,
        };
      });
      written = solveMassLean(led, NONE, terminal);
      let settled = true;
      for (let index = 0; index < basePieces.length; ++index) {
        if (!lifts[index] || !basePieces[index]!.load) continue;
        const s = basePieces[index]!.seconds;
        if (
          V.distance(written[index]!(0).place, before[index]!(0).place) > close / 4 ||
          V.distance(written[index]!(s / 2).place, before[index]!(s / 2).place) > close / 4 ||
          V.distance(written[index]!(s).place, before[index]!(s).place) > close / 4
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
          ? V.scale(ledWay[0]!.read(0).rate, 1 / pace)
          : readMassWay(ledWay, second, "left").place;
      gains[row]!.push(
        ...[x, y, z].slice(0, moving.length - node).map((g) => (Math.abs(g) < faint ? 0 : g)),
      );
    }
  }
  return gains;
}

describe("solveLeanGains", (): void => {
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
