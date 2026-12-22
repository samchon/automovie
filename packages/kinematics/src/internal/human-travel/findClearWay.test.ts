import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySpace as Space,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITravelRequest } from "./ITravelRequest";
import { findClearWay } from "./findClearWay";

type Props = ITravelRequest["part"]["props"];

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
function find(route: Pick<Props, "avoid" | "within">, rest: Pick<ITravelRequest, "lengths" | "resolved"> = {},
  from: IAutoMovieVector3 = point(0, 0)): ReturnType<typeof findClearWay> {
  return findClearWay(from, [point(0, 6)], { ...rest, part: { type: "travel", props: { start: "start", end: "end", ...route,
    target: { type: "world", transform: { position: point(0, 6), rotation: Q.identity() } } } } });
}
/** The least distance from a point to the way through places. */
function pass(places: readonly IAutoMovieVector3[], at: IAutoMovieVector3, from: IAutoMovieVector3 = point(0, 0)): number {
  return Math.min(...places.map((to, k) => {
    const start: IAutoMovieVector3 = places[k - 1] ?? from, way: IAutoMovieVector3 = V.subtract(to, start);
    const share: number = Math.max(0, Math.min(1, V.dot(V.subtract(at, start), way) / V.dot(way, way)));
    return V.horizontalDistance(V.addScaled(start, way, share), at);
  }));
}

test("a route that avoids nothing keeps its places", () => {
  assert.deepEqual(find({}), { places: [point(0, 6)] });
  assert.deepEqual(find({ avoid: { clearance: 0.5 } }), { places: [point(0, 6)] });
});

test("the way round a circle keeps its clearance and is hardly longer than the shortest one", () => {
  const way = find({ avoid: { clearance: 0.5, obstacles: [{ at: point(0, 3), radius: 0.5 }] } });
  assert.ok(way && !way.refusal && way.places.length > 1);
  assert.ok(vclose(way.places.at(-1)!, point(0, 6), 1e-9));
  assert.ok(pass(way.places, point(0, 3)) >= 1 - 1e-3);
  const length: number = way.places.reduce((sum, to, k) => sum + V.horizontalDistance(way.places[k - 1] ?? point(0, 0), to), 0);
  // Two tangents of a circle of 1 m from 3 m away and the arc between them.
  const shortest: number = 2 * Math.sqrt(8) + 2 * Math.asin(1 / 3);
  assert.ok(length >= shortest - 1e-3 && length < 1.05 * shortest, `${length}`);
});

test("the breadth of both bodies keeps them apart where no clearance is declared", () => {
  const resolved = { avoid: [{ at: point(0, 3), radius: 0.25 }] };
  assert.equal(find({ avoid: { subjects: ["b"] } }, { resolved }), undefined);
  const way = find({ avoid: { subjects: ["b"] } }, { resolved, lengths: { shoulderHalfWidth: 0.2, upperArmRadius: 0.05 } });
  assert.ok(way && pass(way.places, point(0, 3)) >= 0.5 - 1e-3);
});

test("who already stands too close walks away from there", () => {
  const near: IAutoMovieVector3 = point(0.3, 0);
  const way = find({ avoid: { clearance: 0.5, obstacles: [{ at: near, radius: 0.1 }] } });
  assert.ok(way && !way.refusal);
  assert.ok(vclose(way.places.at(-1)!, point(0, 6), 1e-9));
  assert.ok(nclose(pass(way.places, near), 0.3, 1e-3));
});

test("a solid from wall to wall ends the way before it", () => {
  const way = find({ within: { area: { outer: Space.footprintRing([point(-2, -2), point(2, -2), point(2, 8), point(-2, 8)]), holes: [] },
    obstacles: [{ footprint: [point(-2, 3), point(2, 3), point(2, 4), point(-2, 4)] }], clearance: 0.5 } });
  assert.ok(way?.refusal && way.places.length);
  assert.ok(way.places.at(-1)!.z <= 2.5 + 1e-3);
  assert.deepEqual(way.refusal.requested, point(0, 6));
});
