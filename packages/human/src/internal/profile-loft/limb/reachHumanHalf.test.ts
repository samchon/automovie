import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";
import { reachHumanHalf } from "./reachHumanHalf";
import { roundHumanLess } from "./roundHumanLess";

/** As on the average woman, whose bone lies 42 mm behind the middle of her trunk at the seat. */
const BONE: AutoMovieVector3Tuple = [85, 850, -42];
const CLEAR: number = 1;
/** Way over which the half passes round into the plane, in millimetres. */
const WIDE: number = 107;
const TURNS: readonly number[] = Array.from({ length: 168 }, (_, i) => 360 * i / 168);

/** Radius in millimetres of a hip whose cleft is 50 mm deep at the middle of the back, as that of the average woman. */
function radiusOf(x: number, z: number): number {
  const aside: number = AutoMovieGeometryMath.shortestDegrees(AutoMovieGeometryMath.atan2(z, x) * 180 / Math.PI - 270);
  return 135 - 50 * AutoMovieGeometryMath.exp(-(aside * aside) / 144);
}

/** The hip as an upright tube, which counts its readings. */
function hip(): { readonly trunk: Pick<IHumanLimbTube, "placeOf" | "over" | "girdle">; readonly count: { places: number; heights: number } } {
  const count = { places: 0, heights: 0 };
  return {
    count,
    trunk: {
      girdle: 125,
      placeOf: ([, y]) => {
        ++count.places;
        return y / 1000;
      },
      over: ([x, , z]) => {
        ++count.heights;
        return AutoMovieGeometryMath.hypot(x, z) - radiusOf(x, z);
      },
    },
  };
}

/** The least depth under the hip of the points that lie beside the cleft. */
function depthBesideCleft(skinOf: (turn: number) => number): number {
  const depths: number[] = TURNS.flatMap((turn) => {
    const { out, wall } = reachHumanHalf(hip().trunk, BONE, CLEAR, turn);
    const [x, , z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(BONE, AutoMovieGeometrySolidVector.scale(out, roundHumanLess(skinOf(turn), wall, WIDE)));
    return x < 12 && z < BONE[2] ? [radiusOf(x, z) - AutoMovieGeometryMath.hypot(x, z)] : [];
  });
  return Math.min(Infinity, ...depths);
}

test("beside the cleft the half of the hip lies under the skin and has no corner that comes out of it", (): void => {
  const { trunk } = hip();
  assert.ok(depthBesideCleft((turn) => reachHumanHalf(trunk, BONE, CLEAR, turn).skin) > 8);
  // The skin that the way meets first or last let the corner beside the cleft come as near as this, and the join of the parts made it a knot.
  const met = (turn: number): number => gapToHumanSkin(trunk, BONE, reachHumanHalf(trunk, BONE, CLEAR, turn).out, 250) ?? 250;
  assert.ok(depthBesideCleft(met) < 8, `${depthBesideCleft(met)}`);
});

test("away from the plane the half has the skin of the hip", (): void => {
  const { trunk } = hip();
  for (const turn of TURNS.filter((one) => one > 95 && one < 265)) {
    const { out, skin, wall } = reachHumanHalf(trunk, BONE, CLEAR, turn);
    assert.equal(wall, Infinity);
    assert.ok(Math.abs(trunk.over(AutoMovieGeometrySolidVector.add(BONE, AutoMovieGeometrySolidVector.scale(out, skin)), 0)) <= 1e-3, `${turn}`);
  }
});

test("a way out looks for its place once and reads the skin a few times", (): void => {
  for (const turn of TURNS) {
    const { trunk, count } = hip();
    reachHumanHalf(trunk, BONE, CLEAR, turn);
    assert.equal(count.places, 1);
    // The search through the skin of a bent tube looked for the place anew at each reading.
    assert.ok(count.heights <= 12, `${count.heights} at ${turn}`);
  }
});

test("a bone beyond the ends of the trunk meets no skin", (): void => {
  const { skin } = reachHumanHalf({ ...hip().trunk, placeOf: () => null }, BONE, CLEAR, 180);
  assert.equal(skin, 250);
});
