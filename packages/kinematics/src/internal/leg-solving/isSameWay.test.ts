import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { isSameWay } from "./isSameWay";

/** One body with a slide and a hinge, at tolerances of 10 mm and 1 degree. */
const STAGING = {
  bodies: [{ rig: { rig: {}, coordinates: [{ unit: "m", least: -Infinity, most: Infinity }, { unit: "deg", least: -Infinity, most: Infinity }], links: [], joints: [] } }],
  staging: { tolerance: { distance: 0.01, angle: 1, time: 0.001 } },
} as unknown as IAutoMovieResolvedStaging;

const curve = (
  kind: IAutoMovieStagedCurve["kind"],
  times: readonly number[],
  ...cubics: readonly (readonly number[])[]
): IAutoMovieStagedCurve => ({
  kind, width: kind === "scalar" ? 1 : kind === "place" ? 3 : 4,
  times: Float64Array.from(times), coefficients: Float64Array.from(cubics.flat()),
});

/** The body over 2 s. Its place ahead goes as t + t² - t³ / 4, on one cubic or on two of the same way. */
const way = (change: Partial<IAutoMovieResolvedPieces> = {}): readonly IAutoMovieResolvedPieces[] => [{
  body: 0, interval: { start: 0, end: 2 }, holder: -1,
  place: curve("place", [0, 2], [0, 1, 1, -0.25], [1, 0, 0, 0], [0, 0, 0, 0]),
  attitude: curve("attitude", [0, 2], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]),
  coordinates: [null, null], still: Float64Array.of(0.2, 30), ...change,
}];
/** The same place on two cubics that meet at 1 s, the second one off by `bump` times (u (1 - u))² beyond any cubic. */
const halved = (off: number): IAutoMovieStagedCurve => curve("place", [0, 1, 2],
  [0, 1, 1, -0.25], [1, 0, 0, 0], [0, 0, 0, 0],
  // The way around 1 s is 1.75 + 2.25 u + u² / 4 - u³ / 4. The error adds nothing at either end.
  [1.75, 2.25 + off, 0.25 - off, -0.25], [1, 0, 0, 0], [0, 0, 0, 0]);
/** A turn about the vertical axis by so many degrees, small enough for its sine. */
const turned = (degrees: number, sign = 1): IAutoMovieStagedCurve => {
  const half = degrees * Math.PI / 360;
  return curve("attitude", [0, 2], [0, 0, 0, 0], [sign * half, 0, 0, 0], [0, 0, 0, 0], [sign * Math.sqrt(1 - half * half), 0, 0, 0]);
};

test("other knots on one way change nothing, and a difference inside a piece is seen", () => {
  const same = (change: Partial<IAutoMovieResolvedPieces>) => [
    isSameWay(STAGING, way(), way(change)), isSameWay(STAGING, way(change), way()),
  ];
  assert.deepEqual(same({ place: halved(0) }), [true, true]);
  // u - u² is 2/9 at both thirds, so 1 mm there is reached at an error of 4.5 mm.
  assert.deepEqual(same({ place: halved(0.0044) }), [true, true]);
  assert.deepEqual(same({ place: halved(0.0046) }), [false, false]);
  assert.deepEqual(same({ attitude: turned(0.09) }), [true, true]);
  assert.deepEqual(same({ attitude: turned(0.09, -1) }), [true, true]);
  assert.deepEqual(same({ attitude: turned(0.11) }), [false, false]);
  assert.deepEqual(same({ attitude: turned(0.11, -1) }), [false, false]);
});

test("a value that stands still is compared with a curve in its own unit", () => {
  const joints = (slide: number, hinge: number) => way({
    coordinates: [null, curve("scalar", [0, 2], [hinge, 0, 0, 0])], still: Float64Array.of(slide, 0),
  });
  assert.ok(isSameWay(STAGING, way(), joints(0.2, 30)));
  assert.ok(isSameWay(STAGING, way(), joints(0.2009, 30.09)));
  assert.ok(!isSameWay(STAGING, way(), joints(0.2011, 30)));
  assert.ok(!isSameWay(STAGING, way(), joints(0.2, 30.11)));
});

test("the terminal place belongs to the way even when all preceding samples agree", () => {
  const before = way();
  const at = (x: number) => way({ place: { ...before[0]!.place!, terminal: Float64Array.of(x, 1, 0) } });
  assert.ok(isSameWay(STAGING, before, at(4)));
  assert.ok(!isSameWay(STAGING, before, at(8)));
  assert.ok(!isSameWay(STAGING, at(8), before));
});

test("another holder, time or number of entries is another way", () => {
  assert.ok(!isSameWay(STAGING, way(), way({ holder: 0 })));
  assert.ok(!isSameWay(STAGING, way(), way({ parted: [] })));
  assert.ok(!isSameWay(STAGING, way(), way({ interval: { start: 0, end: 1 } })));
  assert.ok(!isSameWay(STAGING, way(), way({ place: null })));
  assert.ok(!isSameWay(STAGING, way(), [...way(), ...way()]));
});
