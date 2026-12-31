import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IClosure } from "./IClosure";
import { closureOpening } from "./closureOpening";
import { closureRows } from "./closureRows";

const RADIAN: number = Math.PI / 180;

/**
 * Bound the opening of a loop on a straight way.
 *
 * @param bow The farthest that `miss` leaves a straight line within a quarter of the way, 0 for a linear `miss`.
 */
function openingOf(
  miss: IClosure["miss"], met: number, bow: IClosure["opening"] = () => 0,
): IClosure["opening"] {
  return (from, to) => closureOpening(miss, from, to, bow(from, to), met);
}

/** The farthest that `amplitude * sin(angle)` leaves a straight line within a quarter of a way. */
function sineBow(amplitude: number): IClosure["opening"] {
  return ([from], [to]) => (amplitude * ((to - from) * RADIAN) ** 2) / 128;
}

/** A crank on the origin whose rod keeps a slider, with the slider's travel toward the crank. */
function crankAndSlider(crank: number, rod: number, travel: number): IClosure & { readonly count: () => number } {
  let readings: number = 0;
  const met: number = 1e-12 * (crank + rod);
  const miss = (angle: number, slide: number): number => {
    ++readings;
    return Math.hypot(crank * Math.cos(angle * RADIAN) - (crank + rod - slide), crank * Math.sin(angle * RADIAN)) - rod;
  };
  return {
    miss,
    // The second derivative of a distance is at most the acceleration and the squared speed over the distance.
    opening: openingOf(miss, met, ([from, start], [to, end]) => {
      const turn: number = Math.abs(to - from) * RADIAN;
      const speed: number = crank * turn + Math.abs(end - start);
      const nearest: number = rod - met - speed / 2;
      return nearest > 0 ? (crank * turn ** 2 + speed ** 2 / nearest) / 128 : Infinity;
    }),
    ends: [0, travel],
    within: 1e-6,
    met,
    most: Infinity,
    probe: [1e-5, 1e-5],
    count: () => readings,
  };
}

/** Check that the loop is closed at the rows and stays strictly within its opening between them. */
function assertClosed({ miss, within, met }: IClosure, rows: readonly IClosure.Row[]): void {
  for (const [index, [to, end]] of rows.entries()) {
    assert.ok(Math.abs(miss(to, end)) <= met, `${miss(to, end)} m open at ${to}`);
    if (index === 0) continue;
    const [from, start] = rows[index - 1]!;
    assert.ok(to > from);
    for (let part: number = 0.1; part < 1; part += 0.1)
      assert.ok(Math.abs(miss(from + part * (to - from), start + part * (end - start))) <= within);
  }
}

describe("The rows of a closed loop", () => {
  test("an explicit follower needs only the three interior checks per straight span", () => {
    let calls: number = 0;
    const base: IClosure = crankAndSlider(0.05, 0.15, 90);
    const miss = (driver: number, followed: number): number => {
      ++calls;
      return followed - driver / 2;
    };
    const loop = {
      ...base,
      miss,
      opening: openingOf(miss, base.met),
      solve: (driver: number): number => driver / 2,
    };
    const { rows, stops } = closureRows(loop);
    assert.deepEqual(stops, []);
    assert.equal(rows.at(-1)![1], 45);
    assert.ok(rows.every(([driver, followed]) => followed === driver / 2));
    // With STEPS = 8 (down from 32), a linear linkage emits 9 rows and <= 28 probes (vs 33 rows / 100 probes).
    assert.ok(rows.length <= 9, `expected <= 9 linear rows, got ${rows.length}`);
    assert.ok(calls <= 4 + 3 * (rows.length - 1), `${calls} probes for ${rows.length} rows`);
    assert.ok(calls <= 32, `expected <= 32 probes on linear linkage, got ${calls}`);
    // Positive control: setting maxStep = 90 / 32 matches prior 32-span probe count (100 probes).
    let oldCalls: number = 0;
    const oldMiss = (driver: number, followed: number): number => {
      ++oldCalls;
      return followed - driver / 2;
    };
    const oldLoop = {
      ...loop,
      miss: oldMiss,
      opening: openingOf(oldMiss, base.met),
      maxStep: 90 / 32,
    };
    const oldResult = closureRows(oldLoop);
    assert.equal(oldResult.rows.length, 33);
    assert.ok(calls < oldCalls / 3, `expected >3x fewer probes (${calls} vs ${oldCalls})`);
  });

  test("an explicit follower is asked with the place that the rows before predict", () => {
    // A follower of half the driver has rows on one line, so two of them predict the next exactly.
    const miss = (driver: number, followed: number): number => followed - driver / 2;
    const asked: [number, number][] = [];
    const { rows, stops } = closureRows({
      ...crankAndSlider(0.05, 0.15, 90),
      miss,
      opening: openingOf(miss, 1e-12),
      solve: (driver: number, near: number): number => {
        asked.push([driver, near]);
        return driver / 2;
      },
    });
    assert.deepEqual(stops, []);
    assert.equal(asked.length, rows.length - 1);
    // Rest alone gives no rate, so the first station is asked from the resting place.
    assert.equal(asked[0]![1], 0);
    for (const [driver, near] of asked.slice(1)) assert.equal(near, driver / 2);
  });

  test("a loop without a dead centre is followed to its end with a few readings for each row", () => {
    const loop = crankAndSlider(0.05, 0.15, 90);
    const { rows, stops } = closureRows(loop);
    const readings: number = loop.count();
    assert.deepEqual(stops, []);
    assert.equal(rows.at(-1)![0], 90);
    assert.ok(Math.abs(rows.at(-1)![1] - (0.2 - Math.sqrt(0.15 ** 2 - 0.05 ** 2))) < 1e-12);
    assertClosed(loop, rows);
    // Halving read the slope at every step of the search and threw every step away that it halved.
    assert.ok(readings <= 10 * rows.length, `${readings} readings for ${rows.length} rows`);
  });

  test("a dead centre is the last row, found without closing in on it row by row", () => {
    const loop = crankAndSlider(0.15, 0.05, 90);
    const { rows, stops } = closureRows(loop);
    const readings: number = loop.count();
    // The rod stands square to the slider's way there.
    const dead: number = Math.asin(1 / 3) / RADIAN;
    assert.equal(stops.length, 1);
    assert.ok(Math.abs(stops[0]! - dead) < 1e-9, `${stops[0]} beside ${dead}`);
    assert.equal(rows.at(-1)![0], stops[0]);
    assert.ok(Math.abs(rows.at(-1)![1] - (0.2 - 0.15 * Math.cos(dead * RADIAN))) < 1e-6);
    assertClosed(loop, rows);
    // Forty halvings toward it left forty steps that no two drawings of the loop can tell apart.
    const near: number = rows.filter(([at]) => dead - at < 1e-6).length;
    assert.equal(near, 1);
    assert.ok(readings <= 20 * rows.length, `${readings} readings for ${rows.length} rows`);
  });

  test("both sides of rest are followed, and a loop at a dead centre has rest alone", () => {
    const loop = crankAndSlider(0.05, 0.15, 90);
    // The crank rests 30 degrees up, so it can go back by 30 and on by 60.
    const slide = 0.2 - 0.05 * Math.cos(30 * RADIAN) - Math.sqrt(0.15 ** 2 - 0.025 ** 2);
    const turned: IClosure = {
      ...loop,
      miss: (angle, way) => loop.miss(angle + 30, way + slide),
      opening: ([from, start], [to, end]) =>
        loop.opening([from + 30, start + slide], [to + 30, end + slide]),
      ends: [-30, 60],
    };
    const { rows, stops } = closureRows(turned);
    assert.deepEqual(stops, []);
    assert.deepEqual([rows[0]![0], rows.at(-1)![0]], [-30, 60]);
    assert.ok(rows.some(([at, followed]) => at === 0 && followed === 0));
    assertClosed(turned, rows);
    const swapped: IClosure = {
      ...loop,
      miss: (way, angle) => loop.miss(angle, way),
      opening: ([from, start], [to, end]) => loop.opening([start, from], [end, to]),
      ends: [0, 0.05],
      most: 5,
    };
    assert.deepEqual(closureRows(swapped), { rows: [[0, 0]], stops: [0] });
  });

  test("a subnormal travel terminates in bounded probes without duplicating zero", () => {
    let calls: number = 0;
    const miss = (a: number, b: number): number => {
      if (++calls > 200) throw new Error(`closureRows did not terminate (${calls} probes)`);
      return b - a;
    };
    const subnormal: IClosure = {
      miss,
      opening: openingOf(miss, 1e-12),
      ends: [0, Number.MIN_VALUE],
      within: 0.001,
      met: 1e-12,
      most: Infinity,
      probe: [1e-5, 1e-5],
    };
    const { rows, stops } = closureRows(subnormal);
    assert.deepEqual(stops, []);
    assert.equal(rows.length, 2);
    assert.deepEqual(rows[0], [0, 0]);
    assert.equal(rows[1]![0], Number.MIN_VALUE);
    assert.ok(Math.abs(rows[1]![1] - Number.MIN_VALUE) <= subnormal.met);
    assert.ok(calls <= 20, `${calls} probes`);
    // Positive control: ordinary travel still follows to end = 1.
    const difference = (a: number, b: number): number => b - a;
    const ordinary = closureRows({
      ...subnormal,
      miss: difference,
      opening: openingOf(difference, subnormal.met),
      ends: [0, 1],
    });
    assert.equal(ordinary.rows.at(-1)![0], 1);
  });

  test("closureRows reuses rest-slope probes instead of sampling (0, ±probe) twice", () => {
    const probe: number = 1e-5;
    let restFollowProbes: number = 0;
    const miss = (a: number, b: number): number => {
      if (a === 0 && Math.abs(b) === probe) ++restFollowProbes;
      return b - 0.5 * a;
    };
    const loop: IClosure = {
      miss,
      opening: openingOf(miss, 1e-12),
      ends: [0, 0.2],
      within: 1e-3,
      met: 1e-12,
      most: Infinity,
      probe: [probe, probe],
    };
    const { rows, stops } = closureRows(loop);
    assert.deepEqual(stops, []);
    assert.ok(Math.abs(rows.at(-1)![1] - 0.1) <= 1e-12);
    // Old closureRows called restsDead (2 probes) then slopeAt(0, 0) (2 more probes) = 4;
    // reusing the central difference probes (0, ±probe) only twice.
    assert.ok(restFollowProbes <= 2, `expected <= 2 rest follower probes, got ${restFollowProbes}`);
  });

  test("preserves coarse dyadic stations as exact settled knots under adaptive subdivision", () => {
    // 2 * sin(theta) over [0, 30 deg] triggers adaptive subdivision past small angles while
    // retaining exact knots at end / 2 = 15 deg (settled within met = 1e-12).
    const miss = (angle: number, rise: number): number => 2 * Math.sin(angle * RADIAN) - rise;
    const loop: IClosure = {
      miss,
      opening: openingOf(miss, 2e-12, sineBow(2)),
      ends: [0, 30],
      within: 1e-6,
      met: 2e-12,
      most: Infinity,
      probe: [1e-5, 1e-5],
    };
    const { rows, stops } = closureRows(loop);
    assert.deepEqual(stops, []);
    const half = rows.find(([at]) => at === 15);
    assert.ok(half !== undefined, "expected exact knot at end / 2 = 15 deg");
    assert.ok(Math.abs(half[1] - 2 * Math.sin(15 * RADIAN)) <= loop.met);
    assertClosed(loop, rows);
  });

  test("does not alias a multi-turn sine oscillation over [0, 5760] degrees", () => {
    // With 8 spans and quarter probes alone, 5760/8 = 720 deg puts every quarter at a multiple of 180 deg.
    const miss = (angle: number, rise: number): number => Math.sin(angle * RADIAN) - rise;
    for (const withSolve of [true, false] as const) {
      const loop: IClosure = {
        miss,
        opening: openingOf(miss, 2e-12, sineBow(1)),
        ...(withSolve ? { solve: (angle: number): number => Math.sin(angle * RADIAN) } : {}),
        ends: [0, 5760],
        within: 1e-2,
        met: 2e-12,
        most: Infinity,
        probe: [1e-5, 1e-5],
      };
      const { rows, stops } = closureRows(loop);
      assert.deepEqual(stops, []);
      assert.equal(rows.at(-1)![0], 5760);
      assertClosed(loop, rows);
      // Independently sample every 90-degree extremum across all 16 revolutions by linear interpolation of rows.
      let rowIdx: number = 0;
      for (let deg: number = 90; deg < 5760; deg += 180) {
        while (rowIdx + 1 < rows.length && rows[rowIdx + 1]![0] < deg) ++rowIdx;
        const [a, ya] = rows[rowIdx]!;
        const [b, yb] = rows[rowIdx + 1]!;
        const interp: number = ya + ((deg - a) / (b - a)) * (yb - ya);
        const exact: number = Math.sin(deg * RADIAN);
        assert.ok(
          Math.abs(exact - interp) <= loop.within,
          `withSolve=${withSolve} aliased at ${deg} deg: interp=${interp} vs exact=${exact}`,
        );
      }
    }
  });
});
