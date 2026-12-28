import { readEveryOrder } from "@automovie/config";
import type { IAutoMovieEnvironmentCollisionShape, IAutoMovieRoutePlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRoutePiece } from "./IRoutePiece";
import type { IRouteRoom } from "./IRouteRoom";
import type { IRouteStand } from "./IRouteStand";
import { prepareRouteBody } from "./prepareRouteBody";
import { prepareRouteGround } from "./prepareRouteGround";
import { prepareRouteLegs } from "./prepareRouteLegs";
import { prepareRouteRoom } from "./prepareRouteRoom";

const STILL = { x: 0, y: 0, z: 0, w: 1 };

/** Level ground of 8 m with a post beside the way. */
const SCENE: IAutoMovieEnvironmentCollisionShape[] = [
  {
    id: "floor", entryId: "floor", partId: null, anchored: true, material: null,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: STILL },
    bounds: { min: { x: -4, y: -1, z: -4 }, max: { x: 4, y: 1, z: 4 } },
    geometry: {
      kind: "ground", spaceId: "place", surfaceId: "floor", key: "floor", rule: { kind: "constant", value: 0 }, holes: [],
      boundary: [{ x: -4, z: -4 }, { x: -4, z: 4 }, { x: 4, z: 4 }, { x: 4, z: -4 }],
    },
  },
  {
    id: "post", entryId: "post", partId: null, anchored: true, material: null,
    frame: { position: { x: 1, y: 1, z: 0 }, rotation: STILL },
    bounds: { min: { x: 0.9, y: 0, z: -0.1 }, max: { x: 1.1, y: 2, z: 0.1 } },
    geometry: { kind: "box", halfExtents: { x: 0.1, y: 1, z: 0.1 } },
  },
];

/** Round, 0.6 m wide and 1.7 m tall. */
const WALKER: IAutoMovieRoutePlan.IBody = {
  shapes: [{
    id: "body", material: "", kind: "capsule", radius: 0.3, halfLength: 0.55,
    transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: STILL },
  }],
  contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.5, step: 0.2, gap: 0.5,
};

/** Trials from two places. The seen stands are those at which the room round the body was read. */
function prepare() {
  const ground = prepareRouteGround(SCENE);
  const body = prepareRouteBody(WALKER, ground, 1);
  const room: IRouteRoom = prepareRouteRoom(SCENE, body, WALKER);
  const seen: IRouteStand[] = [];
  const counted: IRouteRoom = {
    read: (stand, within) => {
      seen.push(stand);
      return room.read(stand, within);
    },
    miss: room.miss,
  };
  return {
    seen,
    stands: [-1, 0.2].map((x) => body.settle({ x, z: 0, heading: 0 }, 0)),
    legs: prepareRouteLegs(body, ground, counted, 0, 0.5, 0.5, 0),
  };
}

const PIECES: readonly IRoutePiece[] = [[0, 1], [90, 0.4], [180, 1], [270, 1]].map(([course, length]) =>
  ({ course: course!, length: length!, turn: 0 }));

test("the room round a place is read once for all pieces that begin there", (): void => {
  const { legs, seen, stands: [here, there] } = prepare();
  for (const piece of PIECES) legs(here!, piece, Infinity);
  assert.equal(seen.filter((stand) => stand === here).length, 1);
  assert.ok(seen.length > PIECES.length, "the ends of the pieces have a room of their own");
  legs(there!, PIECES[0]!, Infinity);
  assert.equal(seen.filter((stand) => stand === there).length, 1);
});

test("a way close by a post is proven by readings that lie as far apart as their room allows", (): void => {
  // The body passes the flat side of the post with a room of 15.5 mm, so two readings prove 31 mm.
  const [spare, from, length] = [0.0155, -1, 2] as const;
  const ground = prepareRouteGround(SCENE);
  const body = prepareRouteBody(WALKER, ground, 1);
  const room: IRouteRoom = prepareRouteRoom(SCENE, body, WALKER);
  const places: number[] = [];
  const legs = prepareRouteLegs(body, ground, {
    read: (stand, within) => {
      places.push(stand.pose.z);
      return room.read(stand, within);
    },
    miss: room.miss,
  }, 0, 0.5, 0.5, 0);
  const pass = (x: number) => legs(body.settle({ x, z: from, heading: 0 }, 0), { course: 0, length, turn: 0 }, undefined, false);
  const leg = pass(1.4 + spare);
  assert.ok(leg !== null && Math.abs(leg.room - spare) < 1e-9);
  const roomAt = (z: number): number => Math.hypot(Math.max(0, Math.abs(z) - 0.1), 0.3 + spare) - 0.3;
  const read: readonly number[] = [...places].sort((a, b) => a - b);
  for (const [i, z] of read.entries())
    if (i > 0) assert.ok(z - read[i - 1]! - roomAt(z) - roomAt(read[i - 1]!) <= 0.5 / 64 + 1e-9);
  /** The readings that halving takes until two of them prove all the way between them. */
  const halve = (a: number, b: number): number =>
    roomAt(a) + roomAt(b) >= b - a ? 0 : 1 + halve(a, (a + b) / 2) + halve((a + b) / 2, b);
  const pace: number = 0.25;
  const halved: number = Array.from({ length: length / pace }, (_, i) => halve(from + i * pace, from + (i + 1) * pace))
    .reduce((sum, one) => sum + one, length / pace + 1);
  assert.ok(places.length < halved, `${places.length} readings where halving took ${halved}`);
  // The same way is refused where the body would touch the post.
  assert.equal(pass(1.4 - spare), null);
});

test("the order of the trials changes no leg", (): void => {
  const { kept, fresh } = readEveryOrder(
    () => {
      const { legs, stands } = prepare();
      return ({ from, piece, most, swift }) => legs(stands[from]!, piece, most, swift);
    },
    [0, 1].flatMap((from) => PIECES.flatMap((piece) =>
      ([[undefined, true], [Infinity, true], [Infinity, false]] as const).map(([most, swift]) => ({ from, piece, most, swift })))),
  );
  assert.deepEqual(kept, fresh);
});
