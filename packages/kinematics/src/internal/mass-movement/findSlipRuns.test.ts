import { observeWork } from "@automovie/config";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieTolerance, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISlipRun } from "./ISlipRun";
import type { SlipBend } from "./SlipBend";
import { boundSlipBend } from "./boundSlipBend";
import { findSlipRuns } from "./findSlipRuns";
import { readContactForces } from "./readContactForces";
import { traceContactSlides } from "./traceContactSlides";

const TOLERANCE: IAutoMovieTolerance = { distance: 0.001, angle: 0.1, time: 0.001 };

/** The runs of a slip along X. */
const find = (speed: (second: number) => number, knots: readonly number[] = [0, 2]): readonly ISlipRun[] =>
  findSlipRuns((_, second) => ({ x: speed(second), y: 0, z: 0 }), knots, TOLERANCE)!;

describe("Times in which a contact slides", (): void => {
  test("a slow grid sample is not the reversal of a linear slip", () => {
    for (const sign of [-1, 1]) {
      const runs = find((t) => sign * 0.04 * (0.51 - t), [0, 1]);
      assert.equal(runs.length, 2);
      assert.equal(runs[0]!.to, runs[1]!.from);
      assert.ok(Math.abs(runs[0]!.to - 0.51) <= TOLERANCE.time);
    }
  });

  test("a slip that comes to rest at a knot ends there", (): void => {
    const runs = find((second) => Math.max(0, 1 - second), [0, 1, 2]);
    assert.deepEqual(runs.map(({ from, to }) => [from, to]), [[0, 1]]);
    assert.ok(runs[0]!.last < 1 && runs[0]!.last > 0.99);
  });

  test("one that turns round is two, without a rest between them", (): void => {
    const runs = find((second) => 1 - second);
    assert.equal(runs.length, 2);
    assert.equal(runs[0]!.to, runs[1]!.from);
    assert.ok(Math.abs(runs[0]!.to - 1) < 3e-3);
    assert.deepEqual([runs[0]!.from, runs[1]!.to], [0, 2]);
  });

  test("a rest between two slips stays one", (): void => {
    const runs = find((second) => (second < 0.5 || second > 1.5 ? 0.1 : 0), [0, 0.5, 1.5, 2]);
    assert.equal(runs.length, 2);
    assert.ok(Math.abs(runs[0]!.to - 0.5) < 3e-3 && Math.abs(runs[1]!.from - 1.5) < 3e-3);
  });

  test("what goes on by no more than both ends may err is no slip", (): void => {
    assert.deepEqual(find(() => 0.0009), []);
    assert.equal(find(() => 0.0011).length, 1);
    assert.deepEqual(find((second) => 0.01 * AutoMovieGeometryMath.sin(10 * Math.PI * second), [0, 0.5, 1, 1.5, 2]), []);
  });

  test("a slow nonzero end keeps the threshold bracket instead of the knot", (): void => {
    for (const floor of [0.0005, 1e-10])
      for (const [knots, crossing] of [
        [[0, 1], 0.9],
        [[0, 1, 1.1], 10 / 11],
      ] as const) {
        const runs = find((second) => Math.max(floor, 0.01 * (1 - second)), knots);
        assert.equal(runs.length, 1);
        assert.ok(Math.abs(runs[0]!.to - crossing) <= TOLERANCE.time + 1e-9, `floor ${floor} run ends at ${runs[0]!.to} instead of ${crossing}`);
      }
  });

  test("a slow approach that stops at a knot ends at the knot", (): void => {
    const runs = find((second) => {
      if (second >= 1) return 0;
      const rest: number = 1 - second;
      return 0.1 * rest * rest;
    }, [0, 1, 2]);
    assert.deepEqual(runs.map(({ from, to }) => [from, to]), [[0, 1]]);
  });

  test("a zero at a knot with immediate renewed motion keeps the threshold bracket", (): void => {
    const runs = find((second) => 0.01 * Math.abs(1 - second), [0, 1, 2]);
    assert.equal(runs.length, 2);
    assert.ok(Math.abs(runs[0]!.to - 0.95) <= TOLERANCE.time + 1e-9, `first run ends at ${runs[0]!.to}`);
    assert.ok(Math.abs(runs[1]!.from - 1.05) <= TOLERANCE.time + 1e-9, `second run starts at ${runs[1]!.from}`);
  });

  test("a renewed hump hidden between zero readings does not extend the run to the knot", (): void => {
    const runs = find((second) => {
      if (second <= 1) return 0.01 * (1 - second);
      const u: number = second - 1;
      const gap: number = u - 0.125;
      return 200 * u * gap * gap;
    }, [0, 1, 2]);
    assert.equal(runs.length, 2);
    assert.ok(Math.abs(runs[0]!.to - 0.95) <= TOLERANCE.time + 1e-9, `first run ends at ${runs[0]!.to}`);
    assert.ok(runs[1]!.from >= 1.129 && runs[1]!.from <= 1.131, `renewed run starts at ${runs[1]!.from}`);
    assert.equal(runs[1]!.to, 2);
  });

  test("a bounded renewed hump finds its two threshold crossings and the later resumption", (): void => {
    const speed = (second: number): number => {
      if (second <= 1) return 0.01 * (1 - second);
      const u: number = second - 1;
      const gap: number = u - 0.125;
      return 200 * u * gap * gap;
    };
    const runs = findSlipRuns(
      (_, second) => ({ x: speed(second), y: 0, z: 0 }),
      [0, 1, 2],
      TOLERANCE,
      (stretch) => stretch.end <= 1 ? 0 : 1200,
    );
    assert.ok(runs !== null);
    assert.equal(runs.length, 3);
    const [start, end, later]: readonly [number, number, number] = [
      1.0001604114451362,
      1.120444067323269,
      1.1293955212315949,
    ];
    assert.ok(Math.abs(runs[0]!.to - 0.95) <= TOLERANCE.time + 1e-9, `first run ends at ${runs[0]!.to}`);
    assert.ok(Math.abs(runs[1]!.from - start) <= TOLERANCE.time + 1e-9, `hump starts at ${runs[1]!.from}`);
    assert.ok(Math.abs(runs[1]!.to - end) <= TOLERANCE.time + 1e-9, `hump ends at ${runs[1]!.to}`);
    assert.ok(Math.abs(runs[2]!.from - later) <= TOLERANCE.time + 1e-9, `later run starts at ${runs[2]!.from}`);
    assert.equal(runs[2]!.to, 2);
  });

  test("a stop at a knot gives the same timing across equivalent knot partitions", (): void => {
    const speed = (second: number): number =>
      Math.max(0, 0.01 * (1 - second), 0.1 * (second - 1.5));
    const check = (runs: readonly ISlipRun[], label: string): void => {
      assert.equal(runs.length, 2, label);
      assert.equal(runs[0]!.to, 1, label);
      assert.ok(
        Math.abs(runs[1]!.from - 1.505) <= TOLERANCE.time + 1e-9,
        `${label} run starts at ${runs[1]!.from}`,
      );
      assert.equal(runs[1]!.to, 2, label);
    };
    for (const knots of [[0, 1, 2], [0, 1, 1.25, 2], [0, 0.97, 1, 2], [0, 0.9, 1, 2], [0, 0.9505, 1, 2]] as const)
      check(find(speed, knots), `knots ${knots.join(",")}`);
    for (const knots of [
      [0, 1, 1.5, 2],
      [0, 1, 1.25, 1.5, 2],
      [0, 0.97, 1, 1.5, 2],
      [0, 0.9, 1, 1.5, 2],
      [0, 0.9505, 1, 1.5, 2],
    ] as const) {
      const runs = findSlipRuns(
        (_, second) => ({ x: speed(second), y: 0, z: 0 }),
        knots,
        TOLERANCE,
        () => 0,
      );
      assert.ok(runs !== null);
      check(runs, `bounded knots ${knots.join(",")}`);
    }
  });

  test("probes crossing short rest pieces keep lookup inspections bounded by binary search", (): void => {
    const tolerance = { distance: 0.001, angle: 0.1, time: 1e-5 };
    const bits = (value: number): number => {
      let count = 0;
      for (let current = value; current > 1; current = Math.floor(current / 2)) ++count;
      return count;
    };
    const makeKnots = (cycles: number): number[] => {
      const knots: number[] = [0];
      for (let cycle = 0; cycle < cycles; ++cycle) {
        const base = 0.5 * cycle;
        knots.push(base + 0.25, base + 0.250005, base + 0.5);
      }
      return knots;
    };
    const speedAt = (second: number): IAutoMovieVector3 => {
      const phase = second - 0.5 * Math.floor(second / 0.5);
      return { x: phase < 0.25 ? 0.05 * (1 - phase / 0.25) : 0, y: 0, z: 0 };
    };
    const plainRun = (cycles: number) => {
      const knots = makeKnots(cycles);
      let calls = 0;
      let reads = 0;
      const watched = new Proxy(knots, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^-?\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const runs = findSlipRuns((_, second) => {
        ++calls;
        return speedAt(second);
      }, watched, tolerance)!;
      assert.equal(runs.length, cycles);
      for (const [cycle, one] of runs.entries())
        assert.equal(one.to, 0.5 * cycle + 0.25);
      return { calls, reads, knots };
    };
    const eight = plainRun(8);
    const sixteen = plainRun(16);
    assert.ok(sixteen.calls <= 2.5 * eight.calls, `${eight.calls} slip calls for 8 stops and ${sixteen.calls} for 16`);
    assert.ok(
      eight.reads <= 8 * 12 * (bits(eight.knots.length) + 2),
      `${eight.reads} knot accesses for 8 stops`,
    );
    assert.ok(
      sixteen.reads <= 16 * 12 * (bits(sixteen.knots.length) + 2),
      `${sixteen.reads} knot accesses for 16 stops`,
    );
    const observedRun = (cycles: number) => {
      const knots = makeKnots(cycles);
      const observed = observeWork((work) => findSlipRuns(
        (_, second) => speedAt(second),
        knots,
        tolerance,
        undefined,
        undefined,
        work,
      ));
      assert.deepEqual(observed.observed, observed.plain);
      assert.deepEqual(observed.after, observed.plain);
      assert.equal(observed.live, 0);
      assert.deepEqual(
        observed.stops.map(([stopped, held]) => [stopped, held]),
        observed.stops.map(() => [true, 0]),
      );
      assert.ok(observed.plain !== null);
      assert.equal(observed.plain.length, cycles);
      const bound = cycles * 4 * (bits(knots.length) + 2);
      const inspections = observed.charged["operations"]!;
      assert.ok(inspections <= bound, `${inspections} lookup inspections exceed ${bound}`);
    };
    observedRun(8);
    observedRun(16);
  });

  test("a pending stop does not extend through opposite slow motion or a renewed slow pulse", (): void => {
    const fixtures = [
      { knots: [0, 0.9, 1, 1.25, 1.5, 2], speeds: (sign: number): readonly number[] => [0.01, 0.001, 0, sign * 0.0004, 0, 0] },
      { knots: [0, 1, 1.25, 1.5, 2], speeds: (sign: number): readonly number[] => [0.01, 0, sign * 0.0004, 0, 0] },
    ] as const;
    for (const { knots, speeds } of fixtures) {
      for (const sign of [-1, 1]) {
        const values = speeds(sign);
        const speed = (second: number): number => {
          for (let index = 0; index + 1 < knots.length; ++index) {
            if (second < knots[index]! || second > knots[index + 1]!) continue;
            const share = (second - knots[index]!) / (knots[index + 1]! - knots[index]!);
            return values[index]! + share * (values[index + 1]! - values[index]!);
          }
          return 0;
        };
        const check = (runs: readonly ISlipRun[] | null): void => {
          assert.ok(runs !== null);
          assert.equal(runs.length, 1);
          assert.ok(Math.abs(runs[0]!.to - 0.95) <= TOLERANCE.time + 1e-9, `run ends at ${runs[0]!.to}`);
          assert.ok(runs[0]!.to < 1, `run was extended to ${runs[0]!.to}`);
        };
        check(find(speed, knots));
        check(findSlipRuns(
          (_, second) => ({ x: speed(second), y: 0, z: 0 }),
          knots,
          TOLERANCE,
          () => 0,
        ));
      }
    }
  });

  test("a first opposite slow reading ends the run near its threshold crossing", (): void => {
    const speed = (second: number): number =>
      second <= 1 ? 0.04 * (0.85 - second) * (1 - second) : 0;
    const check = (runs: readonly ISlipRun[] | null, label: string): void => {
      assert.ok(runs !== null);
      assert.equal(runs.length, 1, label);
      assert.ok(
        Math.abs(runs[0]!.to - 0.7903708798216372) <= TOLERANCE.time + 1e-9,
        `${label} run ends at ${runs[0]!.to}`,
      );
      assert.ok(runs[0]!.to < 1, `${label} run was extended to ${runs[0]!.to}`);
    };
    for (const knots of [[0, 1, 2], [0, 0.875, 1, 2]] as const) {
      check(find(speed, knots), `knots ${knots.join(",")}`);
      check(findSlipRuns(
        (_, second) => ({ x: speed(second), y: 0, z: 0 }),
        knots,
        TOLERANCE,
        () => 0,
      ), `bounded knots ${knots.join(",")}`);
    }
  });

  test("an instant has none, and a slip that nobody can read has no answer", (): void => {
    assert.deepEqual(find(() => 1, [1, 1]), []);
    assert.equal(findSlipRuns(() => null, [0, 2], TOLERANCE), null);
  });
});

describe("A slip with a bound of its third rate", (): void => {
  const [WHOLE, HUMPS]: readonly [number, number] = [2, 8];
  const TURN: number = (2 * Math.PI * HUMPS) / WHOLE;
  /** It rests for an instant at the begin, at the end and at each quarter of a second, and slides 12.5 mm between two of them. */
  const HIGH: number = 0.05;
  const third: number = HIGH * TURN ** 3;

  /** Search the humps with a bound, and count what was read and what stayed open. */
  const search = (bend?: SlipBend, speed = (second: number): number => HIGH * (1 - Math.cos(TURN * second))) => {
    let [reads, open]: [number, number] = [0, 0];
    const runs = findSlipRuns((_, second) => {
      ++reads;
      return { x: speed(second), y: 0, z: 0 };
    }, [0, WHOLE], TOLERANCE, bend, () => { ++open; });
    assert.ok(runs !== null);
    return { runs, reads, open };
  };

  test.each<readonly [string, SlipBend]>([
    ["whole time", () => third],
    ["parts of half a second alone", (_, { start, end }) => (end - start > 0.5 ? Infinity : third)],
  ])("what slides between the places that are read is found by a bound over the %s", (_, bend) => {
    const { runs, open } = search(bend);
    assert.equal(open, 0);
    assert.equal(runs.length, HUMPS);
    // It counts as a rest while it is slower than the tolerance over the whole time.
    const rest: number = Math.acos(1 - TOLERANCE.distance / WHOLE / HIGH) / TURN;
    for (const [hump, { from, to }] of runs.entries()) {
      assert.ok(Math.abs(from - ((hump * WHOLE) / HUMPS + rest)) <= TOLERANCE.time, `hump ${hump} from ${from} s`);
      assert.ok(Math.abs(to - (((hump + 1) * WHOLE) / HUMPS - rest)) <= TOLERANCE.time, `hump ${hump} to ${to} s`);
    }
  });

  test("without a bound its rest is told as open, and with one a rest is proved from three readings", (): void => {
    assert.deepEqual(search(() => null), { runs: [], reads: 3, open: 1 });
    assert.deepEqual(search(() => 0, () => 0.0002), { runs: [], reads: 3, open: 0 });
  });

  test("two frames that shift by cubics give a quadratic slip, and a frame that turns stays below its bound", (): void => {
    const shifts = { place: Float64Array.of(3, 2, 5, 6, 0), turn: Float64Array.of(1, 0, 0, 0, 0) };
    assert.equal(boundSlipBend(shifts, shifts, 0.4, 3), 0);
    // A point on an arm that turns evenly has a velocity that turns along, so its third rate is `arm rate^4`.
    const [arm, rate]: readonly [number, number] = [0.4, 1.7];
    const turns = { place: new Float64Array(5), turn: Float64Array.from({ length: 5 }, (_, order) => rate ** order) };
    const stands = { place: new Float64Array(5), turn: Float64Array.of(1, 0, 0, 0, 0) };
    assert.ok(boundSlipBend(turns, stands, arm, arm) >= arm * rate ** 4);
  });
});

test("a 2.2 mm slide includes travel from both speed crossings", (): void => {
  for (const sign of [-1, 1]) for (const knots of [[0, 1], [0, 0.5, 1]]) {
    const slid = traceContactSlides((_, t) =>
      ({ x: sign * 0.0132 * t * (1 - t), y: 0, z: 0 }), knots, 0.4, TOLERANCE);
    assert.equal(slid.length, 1);
    const { slides } = readContactForces(
      { share: null, force: null, slid, passed: null, load: null },
      { begin: 0.25, end: 0.5 }, 0.125,
    );
    assert.equal(slides?.friction, 0.4);
    assert.equal(slides?.against.x, -sign);
  }
});

test("a repeated knot keeps each velocity and fixed samples are used once", (): void => {
  let calls = 0;
  const runs = traceContactSlides(({ start }) => {
    ++calls;
    return { x: start === 0 ? 1 : -1, y: 0, z: 0 };
  }, [0, 1, 2], 0.4, TOLERANCE);
  assert.deepEqual(runs.map(({ against }) => against.coefficients[0]), [-1, 1]);
  assert.equal(calls, 2 * 9);
});

test("an unreadable slip is distinct from rest, including at the last representable instant", (): void => {
  let unknown = 0;
  let calls = 0;
  for (const mode of ["rest", "missing", "crossing"]) {
    const runs = traceContactSlides((_, second) => {
      assert.ok(++calls < 100);
      return mode === "missing" ? null : { x: mode === "rest" ? 0 : 1.5 - second, y: 0, z: 0 };
    }, [1, 2], 0.4, { ...TOLERANCE, time: 1e-18 }, () => { ++unknown; });
    assert.deepEqual(runs, []);
  }
  assert.equal(unknown, 2);
});

test("smooth slip transitions converge within time tolerance in far fewer reads than bisection", (): void => {
  let calls: number = 0;
  const runs = findSlipRuns(
    (_, second) => {
      ++calls;
      // Smooth non-linear slip crossing zero at sqrt(2) ≈ 1.41421356237.
      return { x: 1 - 0.5 * second * second, y: 0, z: 0 };
    },
    [0, 2],
    { distance: 0.001, angle: 0.1, time: 1e-6 },
  );
  assert.ok(runs !== null && runs.length === 2);
  const root: number = Math.SQRT2;
  assert.ok(Math.abs(runs[0]!.to - root) < 2e-3, `crossing ${runs[0]!.to} near sqrt(2)`);
  assert.equal(runs[0]!.to, runs[1]!.from);
  // 9 grid samples on [0, 2] + Illinois secant refinement (<= 8 reads; pure bisection takes 18+ refinement reads => 27+ total).
  assert.ok(calls <= 18, `expected <= 18 slip reads with Illinois secant, got ${calls}`);
});
