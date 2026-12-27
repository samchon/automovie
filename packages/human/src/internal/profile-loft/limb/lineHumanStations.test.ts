import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineHumanStations } from "./lineHumanStations";

/** A high hip, a waist and ribs, at places of a trunk that lie unevenly. */
const PLACES: readonly number[] = [0.773, 1.346, 1.804, 2.018];
const SIZES: readonly number[] = [1050, 1000, 1100, 1140];

describe("lineHumanStations", (): void => {
  test("passes through each station and is narrowest at the waist's own", (): void => {
    const line: (place: number) => number = lineHumanStations(PLACES, SIZES);
    PLACES.forEach((place, i) => assert.ok(Math.abs(line(place) - SIZES[i]!) < 1e-9));
    for (let place: number = PLACES[0]!; place < PLACES[3]!; place += 0.01) assert.ok(line(place) >= 1000 - 1e-9, `${line(place)} at ${place}`);
  });

  test("passes one station with a slope that is asked for, and all of them where they are", (): void => {
    const line: (place: number) => number = lineHumanStations(PLACES, SIZES, undefined, [1, 40]);
    PLACES.forEach((place, i) => assert.ok(Math.abs(line(place) - SIZES[i]!) < 1e-9));
    assert.ok(Math.abs((line(PLACES[1]! + 1e-5) - line(PLACES[1]! - 1e-5)) / 2e-5 - 40) < 0.1);
  });

  test("runs on beside a tube of one size without a pinch", (): void => {
    const line: (place: number) => number = lineHumanStations([0, 1, 1.4, 2], [90, 60, 50, 50]);
    let before: number = line(0);
    for (let place: number = 0.01; place <= 2; place += 0.01) {
      const size: number = line(place);
      assert.ok(size <= before + 1e-9 && size >= 50 - 1e-9, `${size} after ${before} at ${place}`);
      before = size;
    }
  });

  test("bends at a corner alone, where a chest falls to the notch and a throat rises from it", (): void => {
    const line: (place: number) => number = lineHumanStations([0, 1, 2, 2.4, 3], [40, 30, 10, 14, 20], 2);
    for (let place: number = 2; place <= 3; place += 0.05) assert.ok(Math.abs(line(place) - (10 + 10 * (place - 2))) < 1e-9, `${line(place)} at ${place}`);
    assert.ok(line(1.9) > 11, "the chest still falls just before the notch");
    assert.equal(line(1), 30);
  });

  test("has the same line behind a corner when nothing before it is left", (): void => {
    const [whole, rest]: ((place: number) => number)[] = [
      lineHumanStations([0, 1, 2, 2.4, 3], [40, 30, 10, 14, 25], 2), lineHumanStations([2, 2.4, 3], [10, 14, 25], 0),
    ] as ((place: number) => number)[];
    for (let place: number = 2; place <= 3; place += 0.05) assert.ok(Math.abs(whole!(place) - rest!(place)) < 1e-9, `at ${place}`);
  });

  // A shank above its ankle, in millimetres. Its least station has one neighbour 34 below and one 38 above, and the next is far off.
  test("turns beside a least station no more sharply than the natural spline does, and leaves no two stations' sizes", (): void => {
    const [places, sizes]: [number[], number[]] = [[-44.9, -17, 16.6, 54.1, 279], [59, 42.9, 33, 44.5, 83]];
    const line: (place: number) => number = lineHumanStations(places, sizes);
    const spline: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(places, sizes);
    /** Change of slope between the 10 millimetres before the least station and those after it. */
    const turn = (size: (place: number) => number): number => (size(26.6) - 2 * size(16.6) + size(6.6)) / 10;
    const natural: number = turn((place) => AutoMovieGeometryNaturalSpline.evaluate(spline, place));
    assert.ok(turn(line) <= natural, `${turn(line)} for ${natural}`);
    for (let i: number = 1; i < places.length; ++i)
      for (let share: number = 0; share <= 1; share += 0.02) {
        const size: number = line(places[i - 1]! + share * (places[i]! - places[i - 1]!));
        const [least, most]: [number, number] = [Math.min(sizes[i - 1]!, sizes[i]!), Math.max(sizes[i - 1]!, sizes[i]!)];
        assert.ok(size >= least - 1e-9 && size <= most + 1e-9, `${size} between ${least} and ${most}`);
      }
  });

  test("goes straight on beyond both ends", (): void => {
    const line: (place: number) => number = lineHumanStations(PLACES, SIZES);
    for (const [end, beyond] of [[PLACES[0]!, -0.2], [PLACES[3]!, 0.2]] as const) {
      const [once, twice]: [number, number] = [line(end + beyond) - line(end), line(end + 2 * beyond) - line(end)];
      assert.ok(once !== 0 && Math.abs(twice - 2 * once) < 1e-9);
    }
  });
});
