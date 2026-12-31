import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { keepHumanHairStations } from "./keepHumanHairStations";

const ERROR: number = 0.00038;
const POINTS: number = 49;

/** A hair of 20 cm that hangs, sweeps in one bend, curls, or turns once in a corner. */
function hair(kind: "bend" | "corner" | "curl" | "straight"): { way: number[]; arc: number[]; take: () => number } {
  const at = (t: number): number[] => {
    if (kind === "straight") return [0, -0.2 * t, 0];
    if (kind === "bend") return [0.1 * (1 - AutoMovieGeometryMath.cos(2 * t)), -0.1 * AutoMovieGeometryMath.sin(2 * t), 0.01 * t];
    if (kind === "curl") return [0.008 * AutoMovieGeometryMath.cos(19 * t), -0.13 * t, 0.008 * AutoMovieGeometryMath.sin(19 * t)];
    return [Math.max(0, t - 0.5) * 0.2, -0.2 * Math.min(0.5, t), 0];
  };
  const way: number[] = Array.from({ length: POINTS }, (_, k): number[] => at(k / (POINTS - 1))).flat();
  const arc: number[] = [0];
  for (let k: number = 1; k < POINTS; ++k)
    arc.push(arc[k - 1]! + AutoMovieGeometryMath.hypot(...[0, 1, 2].map((axis) => way[3 * k + axis]! - way[3 * k - 3 + axis]!) as [number, number, number]));
  let reads: number = 0;
  return {
    arc,
    way: new Proxy(way, {
      get: (target, key, receiver): unknown => {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver) as unknown;
      },
    }),
    take: (): number => {
      const count: number = reads;
      reads = 0;
      return count;
    },
  };
}

/** The recursion that stood here: it splits a piece at its farthest station until each holds. */
function split(way: readonly number[], arc: readonly number[], nodes: readonly number[], reach: number): number[] {
  const out: number[] = [nodes[0]!];
  const refine = (low: number, high: number): void => {
    const [a, b]: [number, number] = [nodes[low]!, nodes[high]!];
    let [worst, at]: [number, number] = [0, 0];
    for (let m: number = low + 1; m < high; ++m) {
      const off: number = distance(way, arc, a, b, nodes[m]!);
      if (off > worst) [worst, at] = [off, m];
    }
    if (high - low > 1 && (arc[b]! - arc[a]! > reach || worst > ERROR)) {
      if (worst <= ERROR) at = (low + high) >> 1;
      refine(low, at);
      refine(at, high);
    } else out.push(b);
  };
  refine(0, nodes.length - 1);
  return out;
}

/** Distance of a station from its place on the line between two others. */
function distance(way: readonly number[], arc: readonly number[], a: number, b: number, m: number): number {
  const t: number = (arc[m]! - arc[a]!) / (arc[b]! - arc[a]!);
  return AutoMovieGeometryMath.hypot(...[0, 1, 2].map((axis) =>
    way[3 * a + axis]! + t * (way[3 * b + axis]! - way[3 * a + axis]!) - way[3 * m + axis]!) as [number, number, number]);
}

test("the kept stations hold a hair within the error in one walk down it", (): void => {
  const nodes: number[] = Array.from({ length: POINTS }, (_, k): number => k);
  for (const [kind, reach] of [["straight", 0.07], ["bend", 0.07], ["curl", 0.05], ["curl", 1], ["corner", 1]] as const) {
    const { way, arc, take } = hair(kind);
    const kept: number[] = keepHumanHairStations(way, 0, arc, nodes, reach, ERROR);
    // Two ends of each step, of three coordinates each.
    assert.equal(take(), 6 * (POINTS - 1), kind);
    const before: number[] = split(way, arc, nodes, reach);
    // The control: the recursion reads the stations of a piece again for each split.
    assert.ok(take() > 6 * (POINTS - 1), kind);

    assert.deepEqual([kept[0], kept.at(-1)], [0, POINTS - 1]);
    kept.slice(1).forEach((b, i): void => {
      const a: number = kept[i]!;
      assert.ok(b > a && (b === a + 1 || arc[b]! - arc[a]! <= reach), kind);
      for (let m: number = a + 1; m < b; ++m)
        assert.ok(distance(way, arc, a, b, m) <= ERROR, `${kind}: ${distance(way, arc, a, b, m)} at ${m}`);
    });
    assert.ok(kept.length <= before.length, `${kind}: ${kept.length} for ${before.length} stations`);
  }
});

test("a hair of two stations keeps both", (): void => {
  assert.deepEqual(keepHumanHairStations([0, 0, 0, 0, -1, 0], 0, [0, 1], [0, 1], 0.1, ERROR), [0, 1]);
});
