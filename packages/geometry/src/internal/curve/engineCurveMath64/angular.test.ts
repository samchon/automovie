import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { angular } from "./angular";
import { fieldSlopes } from "./fieldSlopes";

describe("angular", () => {
  test("weighs uneven widths and gives the same handles from any first point", () => {
    // Secants 1, 4 and -3 over widths 1, 2 and 3: the middle one is 9 / (5 / 1 + 4 / 4) = 3 / 2.
    const points: [number, number, number][] = [[0, 0, 5], [1, 0, 5], [9, 0, 5]];
    const widths: number[] = [1, 2, 3];
    const handles = angular(points, widths);
    assert.deepEqual(handles, [[0, 0, 0], [0.5, 0, 0], [0, 0, 0]]);
    for (const shift of [1, 2]) {
      const turn = <T>(row: readonly T[]): T[] => [...row.slice(shift), ...row.slice(0, shift)];
      assert.deepEqual(angular(turn(points), turn(widths)), turn(handles));
    }
  });

  test("measures each interval once where a repeated loop measures it three times", () => {
    for (const count of [8, 16]) {
      let reads: number = 0;
      const widths: number[] = Array.from({ length: count }, (_, i: number): number => 1 + (i % 3));
      const points = Array.from({ length: count }, (_, i: number) =>
        new Proxy<[number, number, number]>([(i * i) % 7, (3 * i) % 5, i], {
          get(target, key, receiver) {
            if (key === "0" || key === "1" || key === "2") ++reads;
            return Reflect.get(target, key, receiver);
          },
        }),
      );
      const handles = angular(points, widths);
      // One pass over the loop and its first point again for the closing interval.
      const bound: number = 3 * (count + 1);
      assert.ok(reads <= bound, `${reads} of ${bound}`);
      // The open rule over three turns has the same intervals around every point of the middle one.
      reads = 0;
      const stations: number[] = [0];
      for (let i: number = 0; i < 3 * count - 1; ++i) stations.push(stations[i]! + widths[i % count]!);
      const repeated = fieldSlopes(stations, stations.map((_, i: number) => [points[i % count]!]));
      assert.ok(reads > bound, `${reads} of ${bound}`);
      handles.forEach((handle, i: number): void =>
        assert.deepEqual(handle, repeated[count + i]![0]!.map((slope: number): number => slope / 3)),
      );
    }
  });

  test("refuses unmatched counts, widths that are not positive and unrepresentable secants", () => {
    const points: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [2, 0, 0]];
    for (const [supports, widths, message] of [
      [points, [1, 1], /^Error: Matching spline field rows required$/],
      [[], [], /^Error: Matching spline field rows required$/],
      [points, [1, 0, 1], /^Error: Increasing spline coordinates required$/],
      [points, [1, 1e-310, 1], /^Error: Spline secants must be finite$/],
      // Only the closing interval is too short.
      [points, [1, 1, 1e-310], /^Error: Spline secants must be finite$/],
    ] as [[number, number, number][], number[], RegExp][])
      assert.throws(() => angular(supports, widths), message);
  });

  test("gives zero handles to equal supports", () => {
    assert.deepEqual(
      angular(
        [
          [1, 1, 1],
          [1, 1, 1],
          [1, 1, 1],
        ],
        [1, 1, 1],
      ),
      [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ],
    );
  });

  test("returns a third of the periodic harmonic-mean PCHIP slope", () => {
    // Supports x = 0, 1, 0, -1 on unit widths: at 1 and -1 the wrapped
    // secants change sign, so the slope is zero; at 0 both secants are
    // +1 or -1, whose Fritsch-Carlson weighted mean is that secant.
    const out = angular(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 0, 0],
        [-1, 0, 0],
      ],
      [1, 1, 1, 1],
    );
    assert.deepEqual(
      out.map((p) => p[0]),
      [1 / 3, 0, -1 / 3, 0],
    );
  });
});
