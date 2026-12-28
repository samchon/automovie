import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { near } from "../test/trial/near";
import { findFirstTouch } from "./findFirstTouch";

const tolerance = { time: 0.001, distance: 0.005 };

describe("The first touch before an overlap", (): void => {
  test("a positive gap inside the distance tolerance still precedes contact", (): void => {
    const first: ReturnType<typeof findFirstTouch> = findFirstTouch({ gapAt: (second: number): number => 0.004 - 0.01 * second, from: 1, low: 0, tolerance });
    assert.ok(first && "second" in first && !first.isOpen);
    near(first.second, 0.4, tolerance.time, "the first zero");
  });

  test("an unrepresentable backward step still visits an interior separation", (): void => {
    const cut: number = 1 + 2 * Number.EPSILON;
    const seen: number[] = [];
    const first: ReturnType<typeof findFirstTouch> = findFirstTouch({
      gapAt: (second: number): number => {
        seen.push(second);
        return second === cut ? 1 : -1;
      },
      low: 1, from: 1 + 4 * Number.EPSILON, cuts: [cut],
      tolerance: { ...tolerance, time: Number.EPSILON / 4 },
    });
    assert.ok(first && "gap" in first && first.apart === cut && first.overlaps > cut, "a jump over zero is not a touch");
    assert.equal(seen[0], cut);
    assert.ok(seen.length <= 2);
  });

  test("a known separation between two backward steps starts a new contact", (): void => {
    interface ITrial {
      readonly low: number;
      readonly first: ReturnType<typeof findFirstTouch>;
      readonly trace: readonly number[];
    }
    function run(low: number): ITrial {
      const trace: number[] = [];
      const first: ReturnType<typeof findFirstTouch> = findFirstTouch({
        from: 1, low, tolerance,
        gapAt: (second: number): number => {
          trace.push(second);
          // A continuous excursion from -0.01 m to +0.01 m and back.
          return Math.max(-0.01, 0.01 - Math.abs(second - 0.9));
        },
      });
      return { low, first, trace };
    }
    const fromClear: ITrial = run(0.9);
    const fromBegin: ITrial = run(0);
    const report: string = JSON.stringify({ fromClear, fromBegin });
    for (const { first } of [fromClear, fromBegin]) {
      assert.ok(first && "second" in first && !first.isOpen, report);
      near(first.second, 0.91, tolerance.time, report);
    }
  });

  test("two that come together are found where nothing lies between them any more", (): void => {
    for (const speed of [0.5, 40]) {
      const first: ReturnType<typeof findFirstTouch> = findFirstTouch({ gapAt: (second: number): number => speed * (2 - second), from: 3, low: 0, tolerance });
      assert.ok(first && "second" in first && !first.isOpen);
      assert.ok(first.second <= 2);
      near(speed * (2 - first.second), 0, tolerance.distance, "the gap that is left");
      near(first.second, 2, tolerance.time, "the second");
    }
  });

  test("a gap that closes smoothly over a long time is met in a few probes instead of a halving for each bit", (): void => {
    // Looking back from 320 s goes in steps of 20 s, and halving one of them down to 1 ms takes 15 probes.
    const [FROM, MEETS] = [320, 233.7];
    const halvings: number = Math.ceil(Math.log2(FROM / 16 / tolerance.time));
    assert.equal(halvings, 15);
    const gaps: readonly ((left: number) => number)[] = [
      (left) => 0.5 * left,
      (left) => 0.02 * left * (1 + left / 400),
      (left) => AutoMovieGeometryMath.sin(left / 30),
      (left) => 3 * (1 - AutoMovieGeometryMath.exp(-left / 15)),
    ];
    for (const [index, gap] of gaps.entries()) {
      const read: number[] = [];
      const first: ReturnType<typeof findFirstTouch> = findFirstTouch({
        gapAt: (second) => {
          read.push(second);
          return gap(MEETS - second);
        },
        from: FROM, low: 0, tolerance,
      });
      assert.ok(first && "second" in first && !first.isOpen, `gap ${index}`);
      near(first.second, MEETS, tolerance.time, `the second of gap ${index}`);
      const probes: number = read.length - 1 - read.findIndex((second) => gap(MEETS - second) > 0);
      assert.ok(probes <= 8, `${probes} probes of gap ${index}`);
    }
  });

  test("a gap that foretells its crossing badly takes four probes at most for one halving", (): void => {
    // Almost nothing is left of the gap from the begin on, or it closes almost at the end at once.
    const [FROM, MEETS] = [320, 233.7];
    const gaps: readonly ((second: number) => number)[] = [
      (second) => (second < MEETS ? 1e-9 : -1e3 * (second - MEETS)),
      (second) => (second < MEETS ? 1e3 * (MEETS - second) : -1e-9),
      (second) => (MEETS - second) ** 9,
    ];
    for (const [index, gap] of gaps.entries()) {
      let reads: number = 0;
      const first: ReturnType<typeof findFirstTouch> = findFirstTouch({
        gapAt: (second) => {
          ++reads;
          return gap(second);
        },
        from: FROM, low: 0, tolerance,
      });
      assert.ok(first !== null);
      const [apart, overlaps] = "gap" in first ? [first.apart, first.overlaps] : [first.second, first.through ?? first.second];
      assert.ok(apart <= MEETS && MEETS <= overlaps && overlaps - apart <= tolerance.time, `gap ${index}: ${JSON.stringify(first)}`);
      // Fifteen doubling steps and five even ones lead back to the bracket, and eight probes at most follow within 1 ms.
      assert.ok(reads <= 20 + 4 * 15 + 8, `${reads} readings of gap ${index}`);
    }
  });

  test("a gap that closes right behind a boundary of the curves is a touch, met at the closing speed", (): void => {
    // Rounding leaves an ulp of the gap at the boundary where two come together, and two
    // that lie an ulp apart begin to close only there.
    for (const before of [1, 0]) {
      const first: ReturnType<typeof findFirstTouch> = findFirstTouch({
        gapAt: (second: number): number => Number.EPSILON + (second < 2 ? before : 1) * (2 - second),
        from: 2.5, low: 0, cuts: [2], tolerance,
      });
      assert.ok(first && "second" in first && !first.isOpen, `closing at ${before} m/s before the boundary`);
      assert.ok(first.second > 2, "the piece before the boundary does not tell the closing speed");
      near(first.second, 2, tolerance.time, "the second");
    }
  });

  test("of two touches the later one belongs to the overlap", (): void => {
    const first: ReturnType<typeof findFirstTouch> = findFirstTouch({ gapAt: (second: number): number => AutoMovieGeometryMath.cos(Math.PI * second), from: 2.8, low: 0, tolerance });
    assert.ok(first && "second" in first);
    near(first.second, 2.5, tolerance.time, "the second");
  });

  test("what touches from the least second on has no first touch", (): void => {
    assert.deepEqual(findFirstTouch({ gapAt: () => -0.1, from: 3, low: 1, tolerance }), { second: 1, isOpen: true });
  });

  test("a jump into an overlap is no touch and gives the seconds around it, and a distance that nobody knows gives nothing", (): void => {
    let jumpCalls: number = 0;
    const jump: ReturnType<typeof findFirstTouch> = findFirstTouch({
      gapAt: (second: number): number => {
        ++jumpCalls;
        return second < 2 ? 1 : -1;
      },
      from: 3,
      low: 0,
      tolerance,
    });
    assert.ok(jump && "gap" in jump);
    assert.equal(jump.gap, 1);
    assert.ok(jump.apart < 2 && jump.overlaps >= 2 && jump.overlaps - jump.apart <= tolerance.time, JSON.stringify(jump));
    assert.ok(jumpCalls < 30, `expected bounded evaluations on jump, got ${jumpCalls}`);
    assert.equal(findFirstTouch({ gapAt: () => null, from: 3, low: 0, tolerance }), null);
  });
});
