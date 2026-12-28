import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { countArrayElements } from "../test/countArrayElements";
import { boxCorners } from "../vectors/vector3";
import { prepareWrapSurroundings } from "./prepareWrapSurroundings";
import { restOnSupport } from "./restOnSupport";

/** A cube of one metre whose top lies `under` metres below the bar along X. */
const cube = (under: number): ISurfaceGapBody => prepareSurfaceGap({
  kind: "points", radius: 0, disc: null,
  parts: [boxCorners({ x: -0.5, y: -1 - under, z: -0.5 }, { x: 0.5, y: -under, z: 0.5 })],
}).value!;

/** A gap to the picometre, since a distance is found by a search. */
const rounded = (gap: number): number => Math.round(gap * 1e12) / 1e12;

test("a bar is read and laid once for all parts that leave its ends where they are", (): void => {
  const readsOf = (unders: readonly number[]): { reads: number; gaps: number[] } => {
    let reads: number = 0;
    const from: IAutoMovieVector3 = { get x() { ++reads; return -1; }, y: 0, z: 0 };
    const to: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const gaps: number[] = [];
    prepareWrapSurroundings(unders.map(cube)).meet(() => from, () => to, 1, (gap) => gaps.push(gap));
    return { reads, gaps };
  };
  const [one, four] = [readsOf([0.25]), readsOf([0.25, 0.5, 0.25, 0.75])];
  assert.deepEqual([one, four].map(({ gaps }) => gaps.map(rounded)), [[0.25], [0.25, 0.5, 0.25, 0.75]]);
  assert.equal(four.gaps[2], four.gaps[0]);
  // Unpacking the bar ends once means further parts read no extra end coordinates.
  assert.equal(four.reads, one.reads);
});

test("a bar whose end is moved by what it hears is measured at its new place from the next part on", (): void => {
  const ends: [IAutoMovieVector3, IAutoMovieVector3] = [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }];
  const gaps: number[] = [];
  prepareWrapSurroundings([0.25, 0.25, 0.25].map(cube)).meet(() => ends[0], () => ends[1], 1, (gap) => {
    gaps.push(gap);
    if (gaps.length === 1) for (const i of [0, 1] as const) ends[i] = { ...ends[i], y: 0.5 };
  });
  assert.deepEqual(gaps.map(rounded), [0.25, 0.75, 0.75]);
});

test("meet reuses a preallocated bar body without allocating typed arrays per bar", (): void => {
  const around = prepareWrapSurroundings([0.25, 0.5, 0.75].map(cube));
  const a: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const b: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const gaps: number[] = [];
  const elements: number = countArrayElements(() => {
    around.meet(() => a, () => b, 1, (gap) => gaps.push(gap));
    around.meet(() => a, () => a, 1, (gap) => gaps.push(gap));
  });
  assert.equal(gaps.length, 6);
  // Pre-fix prepareSurfaceGap allocated 101 typed-array elements across 2 bars; reusing the bar body eliminates all bar allocations.
  assert.ok(elements <= 18, `expected <= 18 typed-array elements across 2 meets, got ${elements}`);
});

test("restOnSupport passes a finite within radius so sphere culling prunes distant bodies", (): void => {
  const seenWithin: number[] = [];
  const near = restOnSupport(
    { x: 0, y: 0.1, z: 0 },
    {
      ball: { centre: { x: 0, y: 0, z: 0 }, radius: 10 },
      meet: (a, _b, within, hear) => {
        seenWithin.push(within);
        const p: IAutoMovieVector3 = a();
        if (p.y < within) hear(p.y, { x: 0, y: 1, z: 0 }, { x: p.x, y: 0, z: p.z });
      },
    },
    0.25,
    1e-4,
  );
  assert.ok(Math.abs(near.point.y - 0.25) < 1e-9);
  assert.ok(
    seenWithin.every((w) => Number.isFinite(w) && w <= 0.25 + 1e-4 + 1e-12),
    `expected finite radius-bounded within, got ${seenWithin}`,
  );

  // Floating anchor farther than radius still finds the nearest surface normal with a finite ball-bounded within.
  const farWithin: number[] = [];
  const around = prepareWrapSurroundings([cube(0)]);
  const floating = restOnSupport(
    { x: 0, y: 3, z: 0 },
    {
      ball: around.ball,
      meet: (a, b, within, hear) => {
        farWithin.push(within);
        around.meet(a, b, within, hear);
      },
    },
    0.25,
    1e-4,
  );
  assert.deepEqual(floating.point, { x: 0, y: 3, z: 0 });
  assert.ok(Math.abs(floating.out.y - 1) < 1e-9);
  assert.ok(
    farWithin.every((w) => Number.isFinite(w)),
    `expected finite within for floating anchor, got ${farWithin}`,
  );
});
