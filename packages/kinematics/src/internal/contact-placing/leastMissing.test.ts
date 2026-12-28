import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingOpponent } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";
import type { IReachSpot } from "./IReachSpot";
import { borderShapes } from "./borderShapes";
import { leastMissing } from "./leastMissing";
import { nearestPlace } from "./nearestPlace";
import { reachShapes } from "./reachShapes";

const BY: IAutoMovieStagingOpponent = { type: "limit", body: "chain", part: "end", field: "site", limit: { value: 1, unit: "m" } };
const ASIDE: IPlanePoint = { x: 1, z: 0 };
const SQUARE: readonly IPlanePoint[] = [{ x: -1, z: -1 }, { x: 1, z: -1 }, { x: 1, z: 1 }, { x: -1, z: 1 }];
const BORDER: readonly IPlaceShape[] = borderShapes(SQUARE, [{ x: 0, z: 0 }], BY);
const TOLD: number = 1e-9;

/** What a chain of 0.5 m misses within a region, and the searches that it takes. */
const ask = (spots: readonly IReachSpot[], region: readonly IPlaceShape[]): { readonly missing: number; readonly searches: number } => {
  let searches: number = 0;
  const find = (to: IPlanePoint, shapes: readonly IPlaceShape[]): IPlanePoint | null => {
    searches += 1;
    return nearestPlace(to, [...region, ...shapes], ASIDE);
  };
  return { missing: leastMissing({ spots, most: 0.5, by: BY, nearest: find }), searches };
};
/** Whether a chain of 0.5 m that is longer by some metres holds a place within a region. */
const serves = (spots: readonly IReachSpot[], region: readonly IPlaceShape[], grown: number): boolean =>
  nearestPlace({ x: 0, z: 0 }, [...region, ...reachShapes(spots, { least: 0, most: 0.5 }, grown, "chain", "end")], ASIDE) !== null;
const spot = (x: number, z: number, height: number): IReachSpot => ({ x, z, height, far: true });
const near = (value: number, expected: number): void => assert.ok(Math.abs(value - expected) <= 2 * TOLD, `${value} is not ${expected}`);

test("a carrier that passes a place asks for half of its way, wherever the border lets the end stand", (): void => {
  // Both spots are 3 m apart and 0.8 m high, so the middle is 1.7 m from each.
  const middle = ask([spot(-1.5, 0, 0.8), spot(1.5, 0, 0.8)], BORDER);
  near(middle.missing, 1.7 - 0.5);
  // Both lie beyond the border, 2 m to its side, so the end stands on it.
  near(ask([spot(-1.5, 3, 0), spot(1.5, 3, 0)], BORDER).missing, 2.5 - 0.5);
  // The far one alone decides: from (3, 0) the border is 2 m away, and the near one is closer.
  near(ask([spot(3, 0, 0), spot(1.2, 0, 0)], BORDER).missing, 2 - 0.5);
  assert.equal(middle.searches, 2);
});

test("of spots over one point only the farthest one is asked for", (): void => {
  const { missing, searches } = ask([spot(0.5, 0, 0.8), spot(0.5, 0, 1.2), spot(0.5, 0, -1.2), spot(-0.5, 0, 0.1)], BORDER);
  // The place under 1.2 m is 1.2 m away from both of its spots and nearer to the other one.
  near(missing, 1.2 - 0.5);
  assert.equal(searches, 2);
});

test("the least length holds against halving, also where a hole takes the best place away", (): void => {
  let state: number = 7;
  const random = (): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 31 - 1;
  };
  let hidden: number = 0;
  for (let round: number = 0; round < 100; ++round) {
    const spots = Array.from({ length: 2 + (round % 3) }, () => spot(2 * random(), 2 * random(), 1 + 0.4 * random()));
    const hole: IPlaceShape = { type: "outside", x: 0.5 * random(), z: 0.5 * random(), size: 0.4 + 0.3 * random(), by: BY };
    const region: readonly IPlaceShape[] = round % 2 ? BORDER : [...BORDER, hole];
    const { missing, searches } = ask(spots, region);
    assert.equal(serves(spots, region, missing + 2 * TOLD), true, `round ${round} is served`);
    assert.equal(serves(spots, region, missing - 2 * TOLD), false, `round ${round} is the least`);
    assert.equal(searches, spots.length);
    // Without the side of the others, the nearest place to each spot can ask for more.
    const nearestOnly = Math.min(...spots.map((one) => {
      const place = nearestPlace(one, region, ASIDE)!;
      return Math.max(...spots.map(({ x, z, height }) => AutoMovieGeometryMath.hypot(place.x - x, place.z - z, height))) - 0.5;
    }));
    if (nearestOnly > missing + 2 * TOLD) ++hidden;
  }
  assert.ok(hidden > 10, `the side of the others decides in ${hidden} rounds`);
});
