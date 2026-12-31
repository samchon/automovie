import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFaults } from "./IFaults";
import { fillCells } from "./fillCells";
import { heldSlip } from "./heldSlip";
import { readCells } from "./readCells";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

describe("Where something that is asked does not hold", (): void => {
  /** Ask that a value stays below 1, to a tolerance of 0.1, and note where it is read. */
  const ask = (
    valueOf: (second: number) => number | string,
    parts: readonly (readonly [start: number, end: number, still: boolean])[],
  ): { readonly found: IFaults; readonly seconds: readonly number[] } => {
    const seconds: number[] = [];
    const found: IFaults = searchFaults({
      parts: parts.map(([start, end, still]) => ({ start, end, still })),
      side: "left",
      read: (second) => {
        seconds.push(second);
        const value: number | string = valueOf(second);
        return typeof value === "string"
          ? value
          : weighRows(second, [sizeRow("", "m", value, [-Infinity, 1], 0.1)]);
      },
    });
    return { found, seconds };
  };

  test("a proof skips only the interior of a moving span and observes the requested side of an instant", () => {
    const probes: [number, string][] = [];
    const interval = { start: 0, end: 1, still: false };
    const at = { start: 1, end: 1, still: false };
    const found = searchFaults({
      parts: [interval, at], side: "left",
      within: () => true,
      read: (second, side) => {
        probes.push([second, side]);
        return weighRows(second, [sizeRow("x", "m", side === "left" ? 2 : 0, [0, 1], 0.1)]);
      },
    });
    assert.deepEqual(probes, [[0, "right"], [1, "left"]]);
    assert.deepEqual(found.faults.map(({ interval }) => interval), [{ start: 1, end: 1 }]);
  });

  describe("A proof over intervals", (): void => {
    /** Search a second that misses from 0.505 to 0.515 s, and count what is read and asked. */
    const prove = (within: (start: number, end: number) => boolean | null, finest?: number) => {
      const seconds: number[] = [];
      let asked: number = 0;
      const found: IFaults = searchFaults({
        parts: [{ start: 0, end: 1, still: false }], side: "left", ...(finest !== undefined && { finest }),
        within: ({ start, end }) => {
          ++asked;
          return within(start, end);
        },
        read: (second) => {
          seconds.push(second);
          return weighRows(second, [sizeRow("", "m", Math.abs(second - 0.51) < 0.005 ? 2 : 0, [0, 1], 0.1)]);
        },
      });
      return { found, seconds, asked };
    };
    const beside = (start: number, end: number): boolean => end <= 0.505 || start >= 0.515;
    const { FRAME_STEP } = AutoMovieGeometryMotionSampling;

    test("finds a miss between two pictures and reads nothing where it holds", (): void => {
      const { found, seconds, asked } = prove(beside, 0.001);
      assert.deepEqual([...seconds].sort((a, b) => a - b).map((second) => Math.round(second * 1200)), [0, 600, 610, 620, 640]);
      const [miss, ...others] = found.faults;
      assert.deepEqual(others, []);
      assert.ok(miss && Math.abs(miss.worst! - 0.5 - FRAME_STEP / 4) < 1e-12);
      assert.ok(miss.interval.start === 0.5 && Math.abs(miss.interval.end - 0.5 - FRAME_STEP / 2) < 1e-12);
      // The same part takes 31 readings without a proof, and they pass over the miss.
      assert.ok(asked <= 16, `${asked} intervals`);
    });

    test("goes no closer than it is asked to", (): void => {
      for (const [finest, reads] of [[undefined, 3], [0.02, 4]] as const) {
        const { found, seconds } = prove(beside, finest);
        assert.deepEqual(found.faults, []);
        assert.equal(seconds.length, reads);
      }
    });

    test("is not asked again where no interval of the part can have one", (): void => {
      const { seconds, asked } = prove(() => null, 0.001);
      assert.equal(asked, 1);
      assert.equal(seconds.length, 31);
      assert.deepEqual(seconds, [...seconds].sort((a, b) => a - b));
    });

    test("that never tells costs at most as many readings again", (): void => {
      const seconds = new Set<number>();
      let reads: number = 0;
      const found: IFaults = searchFaults({
        parts: [{ start: 0, end: 1, still: false }], side: "left", finest: 1e-9, within: () => false,
        read: (second) => {
          ++reads;
          seconds.add(second);
          return weighRows(second, [sizeRow("", "m", 0, [0, 1], 0.1)]);
        },
      });
      assert.deepEqual(found.faults, []);
      assert.equal(reads, 62);
      assert.equal(seconds.size, reads);
    });

    test("leaves the faults of the ordinary readings as they are", (): void => {
      // Above 1.1 around two places, one of which reaches the end.
      const valueOf = (second: number): number => Math.max(1.31 - 20 * (second - 0.3) * (second - 0.3), 0.21 + second);
      const read = (second: number) => weighRows(second, [sizeRow("", "m", valueOf(second), [-Infinity, 1], 0.1)]);
      const parts = [{ start: 0, end: 1, still: false }];
      const holds = (second: number): boolean => valueOf(second) <= 1.1;
      let reads: number = 0;
      const proved: IFaults = searchFaults({
        parts, side: "left",
        // The value has no greatest place inside an interval beside 0.3, so its ends decide there.
        within: ({ start, end }) => holds(start) && holds(end) && (end <= 0.3 || start >= 0.3),
        read: (second) => {
          ++reads;
          return read(second);
        },
      });
      const full: IFaults = searchFaults({ parts, side: "left", read });
      assert.deepEqual(proved, full);
      assert.equal(proved.faults.length, 2);
      assert.ok(reads < 31, `${reads} readings`);
    });

    test("keeps what was read before something is missing", (): void => {
      const found: IFaults = searchFaults({
        parts: [{ start: 0, end: 1, still: false }], side: "left", finest: 0.001,
        within: (interval) => beside(interval.start, interval.end),
        read: (second) => (second > 0.5 && second < 0.52 ? "No place." : weighRows(second, [sizeRow("", "m", 0, [0, 1], 0.1)])),
      });
      assert.deepEqual([found.missing, found.faults], ["No place.", []]);
    });
  });

  test("passing contact gaps retain only spans left open by the proof and reading budget", () => {
    const end = 1 / 64;
    const check = (
      proof: (start: number, finish: number) => boolean | null,
      finest: number,
      miss?: number,
      interval = { start: 0, end },
    ) => {
      let reads = 0;
      let proofs = 0;
      const found = searchFaults({
        parts: [{ ...interval, still: false }], side: "right", held: true, finest,
        between: (from, to) => {
          ++proofs;
          return proof(from.second, to.second);
        },
        read: (second) => {
          ++reads;
          return weighRows(second, [sizeRow("y", "m", second === miss ? 2 : 0, [-1, 1], 0.1)]);
        },
      });
      assert.equal(found.missing, null);
      return { reads, proofs, gaps: found.parts![0]!.unproved, misses: found.faults.map((one) => one.interval) };
    };
    const all = [{ start: 0, end }];
    assert.deepEqual(check(() => null, 0), { reads: 3, proofs: 1, gaps: all, misses: [] });
    assert.deepEqual(check(() => false, end / 2), { reads: 3, proofs: 2, gaps: all, misses: [] });
    const tiny = { start: 1, end: 1 + Number.EPSILON };
    assert.deepEqual(check(() => false, 0, undefined, tiny), { reads: 2, proofs: 1, gaps: [tiny], misses: [] });
    // Three more reads reach the quarters and the first eighth. Only
    // the second quarter has a proof. The rest includes two pending children.
    const partial = check((a, b) => a === end / 4 && b === end / 2, 0);
    assert.deepEqual(partial, {
      reads: 6, proofs: 8, gaps: [{ start: 0, end: end / 4 }, { start: end / 2, end }], misses: [],
    });
    const missed = check(() => false, end / 4, end / 4);
    assert.deepEqual(missed.misses, [{ start: 0, end: end / 2 }]);
    assert.deepEqual(missed.gaps, [{ start: end / 2, end }]);
    assert.deepEqual(check(() => true, 0), { reads: 3, proofs: 2, gaps: undefined, misses: [] });
  });

  test("a held sample keeps both signed part witnesses at a shared cut", (): void => {
    for (const sign of [1, -1]) {
      const found = searchFaults({
        parts: [{ start: 0.5, end: 0.75, still: false }, { start: 0.75, end: 1, still: false }],
        side: "right", held: true, time: 0.001,
        read: (second, side) => {
          const left = second < 0.75 || (second === 0.75 && side === "left");
          const value = sign * 0.01 * (second - (left ? 0.5 : 1));
          return weighRows(second, [sizeRow("x", "m", value, [0, 0], 0.001)]);
        },
      });
      const first = sign * 0.0025;
      assert.deepEqual(found.parts?.flatMap(({ faults }) =>
        faults.map(({ worst, remains }) => [worst, remains.value])),
      [[0.75, first], [0.75, -first]]);
      assert.deepEqual(found.faults.map(({ worst, remains }) => [worst, remains.value]), [[0.75, first]]);
    }
  });

  test("what stands still is read at both ends alone", (): void => {
    const { found, seconds } = ask(() => 2, [[0, 60, true]]);
    assert.deepEqual(seconds, [0, 60]);
    assert.deepEqual(found.faults.map(({ interval }) => interval), [{ start: 0, end: 60 }]);
  });

  test("a miss between two knots is found and reaches to the readings that hold", (): void => {
    // Above 1.1 from 0.4 to 0.6 seconds, with its greatest value in the middle.
    const { found, seconds } = ask((second) => 1.3 - 20 * ((second - 0.5) * (second - 0.5)), [[0, 1, false]]);
    assert.ok(seconds.every((second, index) => index === 0 || second - seconds[index - 1]! <= AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-12));
    const [miss, ...others] = found.faults;
    assert.ok(miss !== undefined && others.length === 0);
    assert.ok(miss.interval.start <= 0.4 && miss.interval.start >= 0.4 - AutoMovieGeometryMotionSampling.FRAME_STEP - 1e-9);
    assert.ok(miss.interval.end >= 0.6 && miss.interval.end <= 0.6 + AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-9);
    assert.ok(miss.worst !== null && Math.abs(miss.worst - 0.5) < 1e-9 && Math.abs(miss.weight - 3) < 1e-9);
    assert.ok(Math.abs(Math.max(...miss.cells.weights) - miss.weight) < 1e-9);
  });

  describe("The change of a verdict", (): void => {
    const TIME: number = 0.001;
    /** Search one second with and without a tolerance of time, and count what that tolerance costs. */
    const narrow = (weightOf: (second: number) => number, time: number = TIME) => {
      const count = (within?: number): { readonly reads: number; readonly found: IFaults } => {
        let reads: number = 0;
        const found: IFaults = searchFaults({
          parts: [{ start: 0, end: 1, still: false }], side: "left", ...(within === undefined ? {} : { time: within }),
          read: (second) => {
            ++reads;
            return weighRows(second, [sizeRow("", "m", 0.1 * weightOf(second), [-Infinity, 0], 0.1)]);
          },
        });
        return { reads, found };
      };
      const { reads, found } = count(time);
      const baseline = count();
      assert.equal(baseline.reads, 31);
      assert.equal(baseline.found.missing, null);
      assert.equal(found.missing, null);
      return { reads, spent: reads - baseline.reads, interval: found.faults[0]!.interval, faults: found.faults.length };
    };

    test("is enclosed within the tolerance of time by three readings where the weight is smooth", (): void => {
      // Above 1 from 0.4 to 0.6 s. Halving a picture of 1/60 to 1/30 s takes five readings for each change.
      const { spent, interval, faults } = narrow((second) => 1.2 - 20 * ((second - 0.5) * (second - 0.5)));
      assert.equal(faults, 1);
      assert.ok(interval.start <= 0.4 && interval.start > 0.4 - TIME - 1e-12, `${interval.start} s`);
      assert.ok(interval.end >= 0.6 && interval.end < 0.6 + TIME + 1e-12, `${interval.end} s`);
      assert.ok(spent <= 6, `${spent} readings for two changes`);
    });

    test("costs as many readings for a tolerance four times as great", (): void => {
      const weightOf = (second: number): number => 1.2 - 20 * ((second - 0.5) * (second - 0.5));
      assert.equal(narrow(weightOf, 4 * TIME).spent, narrow(weightOf).spent);
    });

    test("coarsening a smooth crossing changes its bracket without saving a reading", () => {
      for (const direction of [-1, 1]) {
        const change = (second: number) => 1 + direction * (second - 0.415);
        const exact = narrow(change);
        const coarse = narrow(change, 4 * TIME);
        assert.equal(exact.reads, 33);
        assert.equal(coarse.reads, 33);
        assert.equal(exact.spent, 2);
        assert.equal(coarse.spent, exact.spent);
        const edge = direction > 0 ? "start" : "end";
        assert.ok(Math.abs(exact.interval[edge] - 0.415) <= TIME);
        assert.ok(Math.abs(coarse.interval[edge] - 0.415) > TIME);
      }
    });

    test("a resolved bracket needs no probes and a missing probe stops refinement", () => {
      for (const count of [1, 2]) {
        for (const narrow of [false, true]) {
          let reads = 0;
          let probes = 0;
          const found = searchFaults({
            parts: Array.from({ length: count }, (_, start) => ({ start, end: start + 1, still: false })),
            side: "left", time: narrow ? TIME : 0.04,
            read: (second, side) => {
              ++reads;
              const local = side === "left" ? 1 : second - Math.floor(second);
              if (0.405 < local && local < 0.425) {
                ++probes;
                return "missing pose";
              }
              return weighRows(second, [sizeRow("", "m", 0.1 * (1 + local - 0.415), [-Infinity, 0], 0.1)]);
            },
          });
          assert.equal(reads, (narrow ? 32 : 31) * count);
          assert.equal(probes, narrow ? count : 0);
          assert.equal(found.missing, narrow ? "missing pose" : null);
          assert.equal(found.parts?.length, count);
          assert.equal(found.faults.length, count);
        }
      }
    });

    test("is enclosed within the tolerance of time where the weight jumps", (): void => {
      const { spent, interval, faults } = narrow((second) => second > 0.4123 ? 40 : 0.9);
      assert.equal(faults, 1);
      assert.ok(interval.start <= 0.4123 && interval.start > 0.4123 - TIME - 1e-12, `${interval.start} s`);
      // Two aims of up to two readings each and those that halve a span below 1/30 s.
      assert.ok(spent <= 4 + Math.ceil(Math.log2(AutoMovieGeometryMotionSampling.FRAME_STEP / TIME)), `${spent} readings`);
    });
  });

  test("one second alone is read once, and two misses stay two", (): void => {
    assert.deepEqual(ask(() => 0, [[3, 3, true]]).seconds, [3]);
    const { found } = ask((second) => (Math.abs(second - 1) < 0.5 ? 0 : 2), [[0, 2, false]]);
    assert.equal(found.faults.length, 2);
  });

  test("where something is missing the other parts are still read", (): void => {
    const { found } = ask((second) => (second < 1 ? "No place." : 2), [[0, 1, false], [1, 2, true]]);
    assert.equal(found.missing, "No place.");
    assert.deepEqual(found.faults.map(({ interval }) => interval), [{ start: 1, end: 2 }]);
  });

  test.each([1, -1])("a held point can slip between the middle and either end (%d)", (sign): void => {
    // Each axis peaks at 4/27 of 5.2 mm. Together they exceed 1 mm there but not at halfway.
    const seen: number[] = [];
    const found = searchFaults({
      parts: [{ start: 0, end: 0.02, still: false }],
      side: "left",
      held: true,
      time: 0.0001,
      read: (second) => {
        seen.push(second);
        const u: number = sign === 1 ? second / 0.02 : 1 - second / 0.02;
        const value: number = 0.0052 * u * (1 - u) * (1 - u);
        const change: number = sign * 0.26 * (1 - u) * (1 - 3 * u);
        return weighRows(second, ["x", "z"].map((part) => ({
          ...sizeRow(part, "m", value, [0, 0], 0.001), change,
        })));
      },
    });
    assert.equal(found.faults.length, 1);
    const peak: number = (sign === 1 ? 1 : 2) * 0.02 / 3;
    assert.ok(found.faults[0]!.worst !== null && Math.abs(found.faults[0]!.worst - peak) < 1e-12);
    assert.ok(seen.includes(0.01));
  });

  test("a steady offset cannot hide the peaks of a held point in another direction", (): void => {
    // The signed transverse excursion is zero at the three pictures. Its squared peak
    // in tolerance units is 4/27, so a steady offset of 0.94 puts both peaks outside.
    const end: number = 2 * AutoMovieGeometryMotionSampling.FRAME_STEP;
    for (const [cosine, sine] of [[1, 0], [0, 1], [0.6, 0.8]] as const)
      for (const reverse of [false, true])
        for (const offset of [0.5, 0.94]) {
          const seen: number[] = [];
          const found = searchFaults({
            parts: [{ start: 0, end, still: false }], side: "left", held: true,
            read: (second) => {
              const u: number = second / end;
              const y: number = 8 * u * (u - 0.5) * (u - 1);
              const dy: number = 8 * (3 * u * u - 3 * u + 0.5) / end;
              seen.push(u);
              const rows = [
                { ...sizeRow("x", "m", (cosine * offset - sine * y) * 0.001, [0, 0], 0.001), change: -sine * dy * 0.001 },
                { ...sizeRow("y", "m", (sine * offset + cosine * y) * 0.001, [0, 0], 0.001), change: cosine * dy * 0.001 },
              ];
              return weighRows(second, reverse ? rows.reverse() : rows);
            },
          });
          assert.equal(found.missing, null);
          if (offset === 0.5) {
            assert.deepEqual(seen, [0, 0.5, 1]);
            assert.deepEqual(found.faults, []);
          } else {
            assert.equal(seen.length, 5);
            assert.ok(seen.some((u) => u > 0 && u < 0.5));
            assert.ok(seen.some((u) => u > 0.5 && u < 1));
            assert.equal(found.faults.length, 1);
            assert.ok(found.faults[0]!.weight > 1);
          }
        }
  });

  test("a repeated triangle costs one comparison per distinct pair and keeps the first witness", (): void => {
    // Circumradius 0.55, sides 0.55 sqrt(3) < 1, but the box diagonal exceeds 1.
    const height: number = 0.275 * Math.sqrt(3);
    const triangle = [[0.55, 0], [-0.275, height], [-0.275, -height]] as const;
    for (const count of [24, 48]) {
      let reads: number = 0;
      const samples = Array.from({ length: count }, (_, second) =>
        weighRows(second, triangle[second % 3]!.map((value, k) => ({
          ...sizeRow(k === 0 ? "x" : "y", "m", value, [0, 0], 1),
          get value(): number { ++reads; return value; },
        }))));
      reads = 0;
      assert.equal(heldSlip(samples), null);
      // Two passes over both coordinates, at most two corner bounds and three distances.
      assert.ok(reads <= 4 * count + 4 + 3 * 4, `${reads} coordinate reads`);
    }
    const positions = [-0.6, -0.6, 0.6, -0.6, 0.6].map((x, second) =>
      weighRows(second, [{ ...sizeRow("x", "m", x, [0, 0], 1), pair: second === 0 ? 0 : 1 }]));
    const slip = heldSlip(positions);
    assert.ok(slip);
    assert.equal(slip.second, 1);
    assert.equal(slip.weight, 1.2);
  });

  test("two kept contact spans recompute the diameter and first tied witness across the join", (): void => {
    const parts = [{ start: 0, end: 1, still: false }, { start: 1, end: 2, still: false }];
    let reads: number = 0;
    const read = (second: number) => {
      ++reads;
      return weighRows(second, [sizeRow("x", "m", (second - 1) * 0.75, [0, 0], 1)]);
    };
    const kept = parts.map((part) => {
      const half = searchFaults({ parts: [part], side: "right", held: true, read });
      assert.deepEqual(half.faults, []);
      return half.parts![0]!;
    });
    const full = searchFaults({ parts, side: "right", held: true, read });
    assert.equal(full.faults.length, 1);
    assert.equal(full.faults[0]!.weight, 1.5);
    assert.equal(full.faults[0]!.worst, 0);
    reads = 0;
    const joined = searchFaults({
      parts, side: "right", held: true, read, kept: ({ start }) => kept[start]!,
    });
    assert.deepEqual(joined, full);
    assert.equal(reads, 0);
  });

  test("a fixed contact can slip between two positions inside its tolerance", (): void => {
    const search = (held: boolean): IFaults => searchFaults({
      parts: [{ start: 0, end: 0.02, still: false }, { start: 0.02, end: 0.04, still: false }],
      side: "left",
      held,
      read: (second) => {
        const offset: number = second === 0.01 ? 0.00045 : second === 0.03 ? -0.00035 : 0;
        return weighRows(second, [
          sizeRow("x", "m", offset, [0, 0], 0.001),
          sizeRow("z", "m", offset, [0, 0], 0.001),
          sizeRow("turnX", "deg", second === 0 ? 0.9 : 0, [0, 0], 1),
        ]);
      },
    });
    assert.deepEqual(search(false).faults, []);
    const { faults } = search(true);
    assert.equal(faults.length, 1);
    assert.equal(faults[0]!.worst, 0.01);
    assert.ok(Math.abs(faults[0]!.weight - 0.8 * Math.SQRT2) < 1e-12);
  });

  test("weighRows evaluates 3D positional axes by Euclidean distance", (): void => {
    const sampled = weighRows(1.3, [
      sizeRow("x", "m", 0.0008, [0, 0], 0.001),
      sizeRow("y", "m", 0.0007, [0, 0], 0.001),
      sizeRow("z", "m", 0, [0, 0], 0.001),
    ]);
    const expected: number = Math.sqrt(0.0008 * 0.0008 + 0.0007 * 0.0007);
    assert.ok(sampled.weight > 1);
    assert.ok(Math.abs(sampled.remains - expected) < 1e-12);
  });

  test("held excursions compare both ends of a diameter across cuts even when another sample is farther from the target", (): void => {
    const search = (held: boolean, separate: boolean, offset: number) => searchFaults({
      parts: [{ start: 0, end: 0.01, still: false }, { start: 0.01, end: 0.02, still: false }],
      side: "left",
      held,
      read: (second) => {
        const x: number = second === 0.005 ? -offset : second === 0.015 ? offset : 0;
        const y: number = second === 0 ? 0.7 : 0;
        return weighRows(second, [x, y, 0].map((value, index) => ({
          ...sizeRow(["x", "y", "z"][index]!, "m", value, [0, 0], 1),
          pair: separate && second > 0.01 ? 1 : 0,
          change: 0,
        })));
      },
    });
    assert.deepEqual(search(false, false, 0.6).faults, []);
    assert.deepEqual(search(true, true, 0.6).faults, []);
    assert.deepEqual(search(true, false, 0.5).faults, []);
    for (const offset of [0.6, 0.75]) {
      const { faults } = search(true, false, offset);
      assert.equal(faults.length, 1);
      assert.equal(faults[0]!.worst, 0.005);
      assert.equal(faults[0]!.weight, 2 * offset);
    }
  });

  test("a shared border keeps an established peak on both cells without another read", (): void => {
    const seen: number[] = [];
    const result = readCells({
      interval: { start: 0, end: 2 / 60 }, worst: 1 / 60, weight: 3,
    }, (second) => {
      seen.push(second);
      return 1;
    });
    assert.deepEqual(seen, [0, 1 / 60, 2 / 60]);
    assert.deepEqual([...result.weights], [3, 3]);
  });

  test("score intervals keep both endpoints when multiplication rounds a neighbouring time to a cell border", (): void => {
    for (const { first, count, ...interval } of [
      { start: 0.3833333333333333, end: 0.4, first: 22, count: 2 },
      { start: 0.1, end: 0.18333333333333335, first: 6, count: 6 },
      { start: 0.25, end: 0.25, first: 15, count: 1 },
    ]) {
      let next: number = interval.start;
      const result = fillCells(interval, (from, to) => {
        assert.equal(from, next);
        assert.ok(to >= from);
        next = to;
        return 1;
      });
      assert.equal(next, interval.end);
      assert.equal(result.first, first);
      assert.equal(result.weights.length, count);
    }
  });
});
