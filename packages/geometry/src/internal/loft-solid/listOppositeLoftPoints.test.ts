import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { describe, expect, it } from "vitest";

import { AutoMovieGeometryLoftAssembly } from "../../geometry/solid/AutoMovieGeometryLoftAssembly";
import { listOppositeLoftPoints } from "./listOppositeLoftPoints";

/** A regular polygon round the y axis. */
const ring = (count: number, radius: number, y: number = 0): AutoMovieVector3Tuple[] =>
  Array.from({ length: count }, (_, j) =>
    [radius * Math.cos(2 * Math.PI * j / count), y, radius * Math.sin(2 * Math.PI * j / count)]);

/** Largest miss of a periodic C2 cubic through points on a circle (Hall and Meyer 1976). */
const bend = (count: number, radius: number): number => 5 / 384 * (2 * Math.PI / count) ** 4 * radius;

describe("listOppositeLoftPoints", () => {
  it("names the points themselves where each has an opposite one", () => {
    const row: AutoMovieVector3Tuple[] = ring(8, 10);
    expect(listOppositeLoftPoints(row, [])).toEqual(
      row.map((_, j) => ({ place: row[(j + 4) % 8], nearest: (j + 4) % 8 })));
  });

  it("finds the middle between two points of an odd sketch on its curve", () => {
    const row: AutoMovieVector3Tuple[] = ring(7, 10);
    listOppositeLoftPoints(row, []).forEach(({ place, nearest }, j) => {
      const away: number = Math.hypot(...place.map((v, a) => v + row[j]![a]!));
      expect(away).toBeLessThanOrEqual(bend(7, 10));
      // Two points are equally near, but for the rounding of the lengths.
      expect([(j + 3) % 7, (j + 4) % 7]).toContain(nearest);
    });
  });

  it("goes by the length of the outline and not by the number of points", () => {
    // Eight units round. Three of the six points crowd on the first side.
    const row: AutoMovieVector3Tuple[] = [[0, 0, 0], [0.5, 0, 0], [1, 0, 0], [2, 0, 0], [2, 0, 2], [0, 0, 2]];
    const places: AutoMovieVector3Tuple[] = listOppositeLoftPoints(row, [0, 1, 2, 3, 4, 5]).map(({ place }) => place);
    const right: AutoMovieVector3Tuple[] = [[2, 0, 2], [1.5, 0, 2], [1, 0, 2], [0, 0, 2], [0, 0, 0], [2, 0, 0]];
    places.forEach((place, j) => place.forEach((v, a) => expect(v).toBeCloseTo(right[j]![a]!, 12)));
  });
});

describe("closed ends of sketches with an odd number of points", () => {
  it("closes a ball that is drawn by seven points round every sketch", () => {
    const [radius, count, step] = [10, 7, Math.PI / 24];
    const detail: number = 0.5;
    const mesh: AutoMovieGeometryLoftAssembly.IMesh = AutoMovieGeometryLoftAssembly.mesh({
      type: "part", name: "ball",
      sketch: {
        detail, start: [0, -radius, 0], end: [0, radius, 0],
        rows: Array.from({ length: 23 }, (_, i) =>
          ring(count, radius * Math.sin(step * (i + 1)), -radius * Math.cos(step * (i + 1)))),
      },
    });
    const edges: Map<string, number> = new Map();
    for (let k = 0; k < mesh.indices.length; k += 3)
      for (let i = 0; i < 3; ++i) {
        const key: string = `${mesh.indices[k + i]!}:${mesh.indices[k + (i + 1) % 3]!}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    for (const [key, times] of edges)
      expect([times, edges.get(key.split(":").reverse().join(":"))]).toEqual([1, 1]);
    expect(new Set(mesh.indices).size - edges.size / 2 + mesh.indices.length / 3).toBe(2);
    // Round a sketch and over the tip into the opposite place the curve is off by its bend each time. Along the
    // meridians it is off by theirs, and by what the natural ends behind the tips lose over three knots. A flat
    // sample leaves the ball by a change of curvature of half a step over the squared radius (AutoMovieGeometryLoftAssembly.test.ts).
    const wide: number = Math.SQRT2 * detail;
    const along: number = 2 * 5 / 384 * step ** 4 * radius + radius * step ** 2 / 8 * (2 - Math.sqrt(3)) ** 3;
    const lift: number = wide ** 4 / (8 * radius ** 3) + Math.PI / count / radius ** 2 * wide ** 3 / 11;
    const most: number = 2 * bend(count, radius) + along + lift + detail / 100;
    for (let v = 0; v < mesh.positions.length; v += 3)
      expect(Math.abs(Math.hypot(...mesh.positions.subarray(v, v + 3)) - radius)).toBeLessThanOrEqual(most);
  });
});
