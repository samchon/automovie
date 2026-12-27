import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import type { IScatteredField } from "./IScatteredField";
import { prepareScatteredField } from "./prepareScatteredField";

/** The strengths come out of a system of a few rows with entries up to one, so rounding leaves some units in the last place. */
const ROUNDING: number = 1e-12;

/** Half the reach away the kernel has the share `(1/2)^5 (5/2 + 1) = 7/64`. */
const HALF: number = 7 / 64;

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
