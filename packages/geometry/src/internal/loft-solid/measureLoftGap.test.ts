import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftGap } from "./ILoftGap";
import { blendLoftReadings } from "./blendLoftReadings";
import { measureLoftGap } from "./measureLoftGap";
import { prepareLoftGapSkin } from "./prepareLoftGapSkin";
import { prepareLoftSolid } from "./prepareLoftSolid";

/** Cells of one, their diagonal, and a join as wide as one of them. */
const WIDE: number = Math.sqrt(3);
const RADIUS: number = 1;

function plane(name: string): (distance: number, normal: AutoMovieVector3Tuple) => ILoftComposition.IReading {
  const ring = (y: number): AutoMovieVector3Tuple[] => [[3, y, 0], [0, y, 3], [-3, y, 0], [0, y, -3]];
  const part: ILoftComposition.IPart = {
    type: "part", name, frame: null, root: 0,
    solid: prepareLoftSolid({ detail: 1, rows: [ring(0), ring(3), ring(6)], start: [0, -1, 0], end: [0, 7, 0] }),
  };
  return (distance, normal) => ({
    distance, hold: 1, fold: 0, parts: [{ part, weight: 1, reading: { distance, normal, vertices: [0, 1, 2], shares: [1, 0, 0] } }],
  });
}
const [ROOT, UPPER, LOWER] = [plane("root"), plane("upper"), plane("lower")];

/** Three walls at a point: one at x = 0, and two that face each other across a gap round y = 0. */
const ORDERS = [[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const;
function join(gap: number, x: number, y: number, order: readonly number[]): ILoftComposition.IReading {
  const walls = [ROOT(x, [1, 0, 0]), UPPER(gap / 2 - y, [0, -1, 0]), LOWER(gap / 2 + y, [0, 1, 0])];
  const [first, ...others] = order.map((i) => walls[i]!);
  return others.reduce((result, other, i) =>
    blendLoftReadings(result, other, RADIUS, true, undefined, undefined,
      measureLoftGap([first!, ...others.slice(0, i)].map(prepareLoftGapSkin), prepareLoftGapSkin(other))), first!);
}

test("a gap that is too narrow stays filled up to a third skin that ends it", (): void => {
  for (const order of ORDERS) for (const share of [0.5, 0.8, 0.99]) for (const high of [-0.4, 0, 0.3])
    for (let x: number = 0.02; x < 3; x += 0.05) {
      const gap: number = share * WIDE;
      const { distance, parts } = join(gap, x, high * gap, order);
      assert.ok(distance < 0, `${order} ${gap} ${x} ${distance}`);
      assert.ok(Math.abs(parts.reduce((sum, { weight }) => sum + weight, 0) - 1) < 1e-12);
    }
});

test("a wider gap stays open beyond the round at its end", (): void => {
  for (const order of ORDERS) for (let x: number = RADIUS; x < 3; x += 0.05)
    assert.ok(join(1.01 * WIDE, x, 0, order).distance > 0, `${order} ${x}`);
});

test("a join that weighs one skin above one and the other below zero faces a third as a skin of its direction does", (): void => {
  // A passage of two skins 60 degrees apart, a third of its room away from its end: the slope is 1.09 long.
  const slope: AutoMovieVector3Tuple = [7 / 6 - 1 / 12, -Math.sqrt(3) / 12, 0];
  const length: number = Math.sqrt(slope[0] * slope[0] + slope[1] * slope[1]);
  assert.ok(length > 1.09);
  const way: AutoMovieVector3Tuple = [slope[0] / length, slope[1] / length, 0];
  let filled: number = 0;
  for (let near: number = -2; near < 2; near += 0.17) for (let far: number = -2; far < 4; far += 0.13) {
    const [first, second] = [ROOT(near, [1, 0, 0]), UPPER(near, [0.5, Math.sqrt(3) / 2, 0])];
    const joined: ILoftComposition.IReading = {
      ...first, parts: [{ ...first.parts[0]!, weight: 7 / 6 }, { ...second.parts[0]!, weight: -1 / 6 }],
    };
    const third: ILoftComposition.IReading = LOWER(far, [-way[0], -way[1], 0]);
    const [actual, expected] = [joined, ROOT(near, way)].map((one) => measureLoftGap([prepareLoftGapSkin(one)], prepareLoftGapSkin(third))) as [ILoftGap, ILoftGap];
    assert.ok(Math.abs(actual.filled - expected.filled) < 1e-9, `${near} ${far} ${actual.filled} ${expected.filled}`);
    assert.ok(Math.abs(actual.behind - expected.behind) < 1e-9, `${near} ${far} ${actual.behind} ${expected.behind}`);
    if (actual.filled > 0) ++filled;
  }
  assert.ok(filled > 0);
});

test("a skin that is compared with several others gives its slope once, and one out of reach gives none", (): void => {
  /** Slopes that are asked for while each skin is compared with all before it, kept or prepared anew. */
  const count = (apart: number, kept: boolean): { readonly slopes: number; readonly gaps: ILoftGap[] } => {
    let slopes: number = 0;
    const readings = [ROOT(apart, [1, 0, 0]), UPPER(apart, [0, -1, 0]), LOWER(apart, [0, 1, 0]), ROOT(apart, [-1, 0, 0])].map(
      ({ parts: [one], ...rest }): ILoftComposition.IReading => ({ ...rest, parts: [{
        ...one!, reading: { ...one!.reading, get normal() { ++slopes; return one!.reading.normal; } },
      }] }));
    const skins = readings.map(prepareLoftGapSkin);
    const gaps = readings.slice(1).map((_, i) => kept
      ? measureLoftGap(skins.slice(0, i + 1), skins[i + 1]!)
      : measureLoftGap(readings.slice(0, i + 1).map(prepareLoftGapSkin), prepareLoftGapSkin(readings[i + 1]!)));
    return { slopes, gaps };
  };
  // Skins half a cell away face each other, and those ten cells away do not.
  const [kept, anew, far] = [count(0.5, true), count(0.5, false), count(10, true)];
  assert.equal(kept.slopes, 4);
  assert.equal(anew.slopes, 2 + 3 + 4);
  assert.equal(far.slopes, 0);
  assert.deepEqual(kept.gaps, anew.gaps);
  assert.ok(kept.gaps.some(({ filled }) => filled > 0));
});

test("the distance has no step on the way out of the end of a gap or across it", (): void => {
  const small: number = 1e-5;
  for (const order of ORDERS) for (const gap of [1.2, 1.6, 2]) {
    for (let x: number = 0.02; x < 3; x += 0.013)
      assert.ok(Math.abs(join(gap, x + small, 0.1, order).distance - join(gap, x, 0.1, order).distance) < 4 * small, `${order} ${gap} ${x}`);
    for (let y: number = -gap / 2; y < gap / 2; y += 0.013)
      assert.ok(Math.abs(join(gap, 0.6, y + small, order).distance - join(gap, 0.6, y, order).distance) < 4 * small, `${order} ${gap} ${y}`);
  }
});
