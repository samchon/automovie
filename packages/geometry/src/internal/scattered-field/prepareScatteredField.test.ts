import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { IScatteredField } from "./IScatteredField";
import { prepareScatteredField } from "./prepareScatteredField";

/** The strengths come out of a system of a few rows with entries up to one, so rounding leaves some units in the last place. */
const ROUNDING: number = 1e-12;

/** Half the reach away the kernel has the share `(1/2)^5 (5/2 + 1) = 7/64`. */
const HALF: number = 7 / 64;

test("one site retains the rounded polynomial on a dyadic grid through the support boundary", (): void => {
  const field: IScatteredField.ISolved = solve({ places: [[0, 0, 0]], reach: 1 }, [0], [[1, -2, 4]]);
  // Expanded polynomial on the common integer grid. Converting its
  // numerator rounds once, and division by a power of two is exact.
  const n: bigint = 8192n;
  const denominator: bigint = n * n * n * n * n * n;
  for (let i: bigint = 0n; i < n; ++i) {
    const s: bigint = i * i;
    const exact: bigint = denominator - 15n * s * n * n * n * n + 40n * s * i * n * n * n
      - 45n * s * s * n * n + 24n * s * s * i * n - 5n * s * s * s;
    const expected: number = Number(exact) / Number(denominator);
    const x: number = Number(i) / Number(n);
    assert.deepEqual(field.at([x, 0, 0]), [expected, -2 * expected, 4 * expected]);
  }
  const before: number = adjacentFloat64(1, false);
  assert.equal(field.at([0, before, 0])[0], adjacentFloat64(6, false) * powerOfTwo(-265));
  assert.deepEqual(field.at([0, 1, 0]), [0, 0, 0]);
  assert.deepEqual(field.at([0, adjacentFloat64(1, true), 0]), [0, 0, 0]);
});

test("a half-reach displacement survives extreme units and both direct norm limits", (): void => {
  for (const exponent of [-1022, -391, -390, 0, 500, 501, 1023]) {
    const reach: number = powerOfTwo(exponent);
    const offset: number = reach / 4;
    const field: IScatteredField.ISolved = solve({ places: [[offset, -offset, 0]], reach }, [0], [[64, 0, -128]]);
    assert.deepEqual(field.at([offset, offset, 0]), [7, 0, -14]);
    assert.deepEqual(field.at([offset, offset, reach]), [0, 0, 0]);
  }
  const tiny: number = Number.MIN_VALUE;
  const field: IScatteredField.ISolved = solve({ places: [[0, 0, 0]], reach: 4 * tiny }, [0], [[64, 0, -128]]);
  assert.deepEqual(field.at([0, 0, 2 * tiny]), [7, 0, -14]);
});

test.each([1, 2, 3, 4, 5])("opposite shifts at nearby places survive a %i-dimensional refit", (dimensions: number): void => {
  // The sites are distinct at the pivot gate, but their opposite strengths
  // amplify a one-ulp change in the off-diagonal kernel to 1/32 of a shift.
  const places: number[][] = [0, 1.64e-8].map((x: number): number[] => [x, 0, 0, 0, 0].slice(0, dimensions));
  const field: IScatteredField = value(prepareScatteredField({ places, reach: 1 }));
  const still: IScatteredField.ISolved = value(field.solve([0, 1], [[0, 0, 0], [0, 0, 0]]));
  const moved: IScatteredField.ISolved = value(field.solve([0, 1], [[0, 0, 1], [0, 0, -1]]));
  const reset: IScatteredField.ISolved = value(field.solve([0, 1], [[0, 0, 0], [0, 0, 0]]));
  for (const [i, point] of places.entries()) {
    assert.deepEqual(still.at(point), [0, 0, 0]);
    near(moved.at(point), [0, 0, i === 0 ? 1 : -1]);
    assert.deepEqual(reset.at(point), [0, 0, 0]);
  }
});

test("two places half a reach apart share their shifts as the two equations of the field say", (): void => {
  const field: IScatteredField.ISolved = solve({ places: [[0, 0, 0], [2, 0, 0]], reach: 4 }, [0, 1], [[3, 0, 1], [0, 5, 0]]);
  // Strengths p and q with p + 7/64 q = a and 7/64 p + q = b, so that p + q = (a + b) / (1 + 7/64).
  // Between the two each one is a quarter of the reach away: (3/4)^5 (5/4 + 1).
  const quarter: number = 0.75 * 0.75 * 0.75 * 0.75 * 0.75 * 2.25;
  near(field.at([1, 0, 0]), [3, 5, 1].map((sum: number): number => sum * quarter / (1 + HALF)));
  // Half a reach before the first place only that one acts, with p = (a - 7/64 b) / (1 - (7/64)^2).
  const whole: number = 1 - HALF * HALF;
  near(field.at([-2, 0, 0]), [3 * HALF / whole, -5 * HALF * HALF / whole, HALF / whole]);
});

test("one place moves its surroundings by the kernel alone and nothing from the reach on", (): void => {
  const field: IScatteredField.ISolved = solve({ places: [[1, 2, 3]], reach: 10 }, [0], [[4, -8, 16]]);
  near(field.at([1, 7, 3]), [4 * HALF, -8 * HALF, 16 * HALF]);
  // The slope vanishes there too: a thousandth before the reach nothing of it is left.
  near(field.at([10.999, 2, 3]).map((part: number): number => part / 0.001), [0, 0, 0]);
  assert.deepEqual(field.at([11, 2, 3]), [0, 0, 0]);
  assert.deepEqual(field.at([1, 2, 30]), [0, 0, 0]);
});

test.each([1, 2, 3, 4, 5])("a field in %i dimensions takes every place by its own shift", (dimensions: number): void => {
  const places: number[][] = Array.from({ length: 7 }, (_, i: number): number[] =>
    Array.from({ length: dimensions }, (__, axis: number): number => (axis === 0 ? i : ((i + 1) * (axis + 2)) % 5)));
  const shifts: AutoMovieVector3Tuple[] = places.map((_, i: number): AutoMovieVector3Tuple => [i - 3, 2 - i, i % 2]);
  const field: IScatteredField.ISolved = solve({ places, reach: 6 }, places.map((_, i: number): number => i), shifts);
  places.forEach((place: number[], i: number): void => near(field.at(place), shifts[i]!));
});

test.each([3, 4])("a point in %i dimensions is read once and gives the exact shift of its five-dimensional embedding", (dimensions: number): void => {
  const places: number[][] = Array.from({ length: 24 }, (_, i: number): number[] => [
    (i % 2 ? 1 : -1) * (3 + 7 * (i >> 1) % 11), 5 * (i >> 1) % 17, (i >> 1) * 1.7, i / 3,
  ].slice(0, dimensions));
  const shifts: AutoMovieVector3Tuple[] = places.map(([x, y, z]: number[]): AutoMovieVector3Tuple => [x! / 7, z! / 3 - 1, y! / 9]);
  const order: number[] = places.map((_, i: number): number => i);
  const lift = (point: number[]): number[] => [...point, 0, 0].slice(0, 5);
  const space: IScatteredField.ISolved = solve({ places, reach: 14 }, order, shifts);
  const lifted: IScatteredField.ISolved = solve({ places: places.map(lift), reach: 14 }, order, shifts);
  let reads: number = 0;
  function counted(point: number[]): number[] {
    return new Proxy(point, {
      get(target: number[], key: string | symbol): unknown {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key);
      },
    });
  }
  let moved: number = 0;
  for (let i: number = 0; i < 400; ++i) {
    const point: number[] = [(i * 37 % 101) / 2.5 - 20, (i * 53 % 97) / 3 - 6, (i * 29 % 89) / 3 - 4, i % 9].slice(0, dimensions);
    reads = 0;
    const at: AutoMovieVector3Tuple = space.at(counted(point));
    assert.ok(reads <= dimensions);
    reads = 0;
    assert.deepEqual(at, lifted.at(counted(lift(point))));
    assert.ok(reads > 5);
    if (at.some((part: number): boolean => part !== 0)) ++moved;
  }
  assert.ok(moved > 100 && moved < 400, `${moved}`);
});

test("the unit of the lengths does not change a shift", (): void => {
  const places: number[][] = [[0, 0, 0], [3, 1, 0], [1, 4, 2], [1, 4, 2.5]];
  const shifts: AutoMovieVector3Tuple[] = [[1, 0, 0], [0, 2, 0], [0, 0, 3], [0, 0, 5]];
  const [plain, scaled]: IScatteredField.ISolved[] = [1, 1000].map((unit: number): IScatteredField.ISolved =>
    solve({ places: places.map((place: number[]): number[] => place.map((part: number): number => unit * part)), reach: 7 * unit }, [0, 1, 2, 3], shifts));
  near(scaled!.at([2000, 1500, 500]), plain!.at([2, 1.5, 0.5]));
});

test("a part of a larger set gives the field of that part alone", (): void => {
  const places: number[][] = [[0, 0], [9, 9], [2, 1], [1, 3]];
  const shifts: AutoMovieVector3Tuple[] = [[1, 2, 3], [-1, 0, 4]];
  const part: IScatteredField.ISolved = solve({ places, reach: 5 }, [3, 0], shifts);
  const alone: IScatteredField.ISolved = solve({ places: [places[3]!, places[0]!], reach: 5 }, [0, 1], shifts);
  assert.deepEqual(part.at([1, 1]), alone.at([1, 1]));
});

test("a set without a place moves nothing", (): void => {
  assert.deepEqual(solve({ places: [], reach: 1 }, [], []).at([0, 0, 0]), [0, 0, 0]);
});

test("a set needs a reach and a space in which the kernel is positive definite", (): void => {
  for (const [props, path] of [
    [{ places: [[0]], reach: 0 }, "$input.reach"],
    [{ places: [[0]], reach: -1 }, "$input.reach"],
    [{ places: [[0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0]], reach: 1 }, "$input.places[0]"],
    [{ places: [[]], reach: 1 }, "$input.places[0]"],
    [{ places: [[0, 0], [1, 0], [1, 0, 0]], reach: 1 }, "$input.places[2]"],
  ] as const) {
    const result: ReturnType<typeof prepareScatteredField> = prepareScatteredField(props);
    assert.equal(result.success, false);
    assert.equal(!result.success && result.errors[0]!.path, path);
  }
});

test.each([0, 1e-12])("places %f apart give an error instead of a field", (apart: number): void => {
  const result: ReturnType<IScatteredField["solve"]> = value(prepareScatteredField({ places: [[0], [apart]], reach: 1 })).solve([0, 1], [[0, 0, 0], [1, 0, 0]]);
  assert.equal(result.success, false);
  assert.equal(!result.success && result.errors[0]!.path, "$input.indices");
});

function solve(props: IScatteredField.IProps, indices: readonly number[], shifts: readonly AutoMovieVector3Tuple[]): IScatteredField.ISolved {
  return value(value(prepareScatteredField(props)).solve(indices, shifts));
}

function value<T>(result: { readonly success: true; readonly value: T } | { readonly success: false; readonly value: null }): T {
  assert.ok(result.success);
  return result.value;
}

function near(drawn: readonly number[], asked: readonly number[]): void {
  assert.ok(drawn.length === asked.length && drawn.every((part: number, i: number): boolean => Math.abs(part - asked[i]!) < ROUNDING),
    `${JSON.stringify(drawn)} instead of ${JSON.stringify(asked)}`);
}

test("two independent pairs retain their old shifts across solves, edits and failed selections", () => {
  const places = [[0], [1], [3], [4]];
  const field = value(prepareScatteredField({ places, reach: 2 }));
  const order = [0, 1, 2, 3];
  const shifts: AutoMovieVector3Tuple[] = [[1, 0, 0], [0, -2, 0], [0, 0, 3], [4, 0, 1]];
  const original = value(field.solve(order, shifts));
  const changed = value(field.solve(order, [...shifts].reverse()));
  places[0]![0] = 6;
  order.reverse();
  const reversed = value(field.solve(order, shifts));
  assert.equal(field.solve([1, 1], shifts.slice(0, 2)).success, false);
  const restored = value(field.solve([...order].reverse(), shifts));
  [0, 1, 3, 4].forEach((x, i) => {
    near(original.at([x]), shifts[i]!);
    near(changed.at([x]), shifts[3 - i]!);
    near(reversed.at([x]), shifts[3 - i]!);
    near(restored.at([x]), shifts[i]!);
  });
  near(original.at([-1]), [HALF / (1 - HALF * HALF), 2 * HALF * HALF / (1 - HALF * HALF), 0]);
});
