import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";
import { boxCorners } from "../vectors/vector3";
import { prepareWrapSurroundings } from "./prepareWrapSurroundings";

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
  // A further part only asks where the bar comes nearest to its middle, which reads the end twice.
  assert.equal(four.reads - one.reads, 2 * 3);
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
