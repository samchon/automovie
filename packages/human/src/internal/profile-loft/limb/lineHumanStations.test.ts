import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanStationSpan } from "./IHumanStationSpan";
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

  test("an upper shoulder still narrowing at its next station rounds by the whole fall", () => {
    // On equal spans the natural cubic has tangents 8, -16, -34,
    // -28. The upper parabola ending at -34 must start at -26.
    const line = lineHumanStations([0, 1, 2, 3], [100, 100, 70, 40], undefined, undefined, undefined, 1);
    const upper = (t: number) => 100 - 26 * t - 4 * t * t;
    assert.equal(line(1), 100);
    assert.ok(Math.abs(line(1.25) - (upper(0.25) - 30 / 32)) < 1e-9);
    for (const t of [0.5, 0.75, 1])
      assert.ok(Math.abs(line(1 + t) - upper(t)) < 1e-9);
  });

  test("the knee can narrow past its tape without moving the ankle or turning early", () => {
    // Equal spans with secants -20 and 4 give natural slopes -26,
    // -8 and 10. At the midpoint a cubic adds (left - right) / 8
    // to the mean width. The ordinary minimum instead has slope zero.
    const sizes = [90, 70, 74];
    const usual = lineHumanStations([0, 1, 2], sizes);
    const through = lineHumanStations([0, 1, 2], sizes, undefined, undefined, undefined, undefined, 1);
    const after = lineHumanStations([-1, 0, 1, 2], [80, ...sizes], 1, undefined, undefined, undefined, 2);
    const before = lineHumanStations([0, 1, 2, 3], [...sizes, 80], 2, undefined, undefined, undefined, 1);
    for (const line of [through, after, before]) {
      assert.deepEqual([0, 1, 2].map(line), sizes);
      assert.equal(line(0.5), 77.75);
      assert.equal(line(1.5), 69.75);
    }
    assert.equal(usual(1.5), 70.75);
    const ankle = lineHumanStations([0, 1, 2], sizes, undefined, [2, 0], undefined, undefined, 1);
    assert.equal(ankle(1.5), 71);
    // Reversing the sizes makes the natural slope positive. The
    // incoming span must still fall all the way to the joint.
    const reversed = lineHumanStations([0, 1, 2], [74, 70, 90], undefined, undefined, undefined, undefined, 1);
    assert.equal(reversed(0.5), 70.75);
  });

  test("the hollow below the knee disappears as the calf flattens", () => {
    // The hollow must also vanish continuously as the calf
    // flattens and the joint ceases to be a local minimum.
    for (const change of [-1 / 16, -1 / 32, 0, 1 / 32, 1 / 16]) {
      const flat = lineHumanStations([0, 1, 2], [90, 70, 70 + change], undefined, undefined, undefined, undefined, 1);
      assert.equal(flat(1), 70);
      assert.ok(Math.abs(flat(1.5) - 70) <= Math.abs(change), String(flat(1.5)));
    }
  });

  test("a longer calf span keeps the knee tangent within the shorter span's displacement", () => {
    // Double only the calf span at unchanged secants. The natural
    // slopes are -24, -12 and 12. A shared slope of -6 keeps the
    // calf's tangent displacement within the shorter span's range.
    const longer = lineHumanStations([0, 1, 3], [90, 70, 78], undefined, undefined, undefined, undefined, 1);
    assert.equal(longer(0.5), 77.75);
    assert.equal(longer(2), 69.5);
  });

  test("repeated and scattered cuts locate one span without scanning from the hip", () => {
    for (const count of [32, 64]) {
      const knots = Array.from({ length: count + 3 }, (_, i) => i * (i + 1));
      const sizes: number[] = knots.map((_, i) => i % 2 ? 90 : 70);
      for (const shift of [0, 3, 0]) {
        const widths = sizes.slice();
        widths[4] = sizes[4]! + shift;
        let reads = 0;
        const places = knots.slice();
        knots.forEach((place, i) => Object.defineProperty(places, i, {
          get: () => {
            ++reads;
            return place;
          },
        }));
        const line = lineHumanStations(places, widths);
        // Two neighbour reads per rise, four per interior spline row,
        // the tangent pass and the two end searches.
        const setup = reads;
        const depth = 32 - Math.clz32(knots.length - 1);
        const faults = [];
        for (let i = 0; i < count; ++i) {
          const span = 1 + (i * 17) % count;
          const a = knots[span]!;
          const b = knots[span + 1]!;
          const start = reads;
          const cut = line(a + (b - a) / 4);
          const once = reads - start;
          // Both ends are extrema, so their tangents vanish.
          assert.equal(cut, (27 * widths[span]! + 5 * widths[span + 1]!) / 32);
          const again = reads;
          assert.equal(line(a + (b - a) / 4), cut);
          assert.equal(line((a + b) / 2), (widths[span]! + widths[span + 1]!) / 2);
          assert.equal(line(b), widths[span + 1]);
          if (once > depth + 2 || reads !== again)
            faults.push({ once, repeat: reads - again });
        }
        assert.ok(setup <= 9 * knots.length + 24, String(setup));
        assert.deepEqual(faults.slice(0, 2), []);
      }
    }
  });

  test.each([8, 16])("a fitted span of %i knots needs no spline until a natural tangent is used", (count) => {
    const places = Array.from({ length: count }, (_, i) => i);
    const values = places.map((i) => i === 1 ? 100 : i === 2 ? 70 : 80 + i);
    const measured = values.slice();
    let reads = 0;
    values.forEach((value, i) => Object.defineProperty(measured, i, {
      get() { ++reads; return value; },
    }));
    const limit = 2 * count + 2;
    const line = lineHumanStations(places, measured);
    // A maximum and minimum have zero tangents. The setup can read
    // the first two sizes and both ends of each secant.
    assert.equal(line(1.5), 85);
    const flat = reads;
    assert.ok(flat <= limit, String(flat));
    // Eagerly constructing the spline for this same span exceeds the
    // bound even before evaluating any derivatives.
    const reference = AutoMovieGeometryNaturalSpline.create(places, measured);
    assert.ok(reads > limit);
    const p = count - 3;
    const slope = (i: number) => Math.min(3, Math.max(0, AutoMovieGeometryNaturalSpline.derivative(reference, i)[0]));
    const expected = (values[p]! + values[p + 1]!) / 2 + (slope(p) - slope(p + 1)) / 8;
    assert.equal(line(p + 0.5), expected);
    const once = reads;
    assert.equal(line(p + 0.5), expected);
    assert.ok(reads - once <= 2);
  });

  test.each([8, 16])("an exact cut at a nonzero knot needs no tangent from %i stations", (count) => {
    const places = Array.from({ length: count }, (_, i) => i);
    const values = places.map((i) => 10 + i);
    const measured = values.slice();
    let remote = 0;
    Object.defineProperty(measured, count - 1, {
      get() { ++remote; return values[count - 1]; },
    });
    const line = lineHumanStations(places, measured);
    // Only the last secant needs the remote sample at construction.
    assert.equal(line(3), 13);
    assert.ok(remote <= 1);
    assert.equal(line(3.5), 13.5);
    assert.ok(remote > 1);
    const broken = values.slice();
    broken[count - 1] = NaN;
    assert.ok(Number.isNaN(lineHumanStations(places, broken)(3)));
    assert.ok(Number.isNaN(lineHumanStations(places, values, undefined, [3, Infinity])(3)));
    assert.ok(Object.is(lineHumanStations([0, 1, 2], [1, -0, -1])(1), 0));
  });

  test.each([32, 64])("coordinates share a cut only across matching knots in %i spans", (count) => {
    const knots = Array.from({ length: count + 1 }, (_, i) => i * (i + 1));
    const values = knots.map((_, i) => i % 2 ? 90 : 70);
    const measured = knots.slice();
    let visits = 0;
    knots.forEach((x, i) => Object.defineProperty(measured, i, {
      get() { ++visits; return x; },
    }));
    const span: IHumanStationSpan = { place: NaN, from: 0, low: 0, high: 0, way: 0, near: 0, far: 0 };
    const line = (places: number[], shared?: IHumanStationSpan) =>
      lineHumanStations(places, values, undefined, undefined, undefined, undefined, undefined, shared);
    const leader = line(knots, span);
    const follower = line(measured, span);
    const separate = line(measured);
    // A different end of a span can still enclose the same cut.
    const shifted = knots.map((x, i) => x + (i % 2 ? 0.25 : 0));
    const other = line(shifted, span);
    const expected = line(shifted);
    for (const i of [count - 2, 2, count - 3, 1]) {
      const place = (knots[i]! + knots[i + 1]!) / 2;
      const value = leader(place);
      visits = 0;
      assert.equal(follower(place), value);
      assert.ok(visits <= 2, String(visits));
      visits = 0;
      assert.equal(separate(place), value);
      assert.ok(visits > 2, String(visits));
      assert.equal(other(place), expected(place));
      assert.notEqual(other(place), value);
      assert.equal(follower(place), value);
      assert.equal(leader(knots[i]!), values[i]);
      assert.equal(follower(knots[i]!), values[i]);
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
