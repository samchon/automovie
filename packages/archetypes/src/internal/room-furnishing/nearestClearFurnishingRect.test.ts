import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nearestClearFurnishingRect } from "./nearestClearFurnishingRect";

const ROOM = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
const UNIT = { minX: -0.5, maxX: 0.5, minZ: -0.5, maxZ: 0.5 };
const PILLAR = new Map([["pillar", { minX: 4, maxX: 6, minZ: 4, maxZ: 6 }]]);

test("keeps a clear request where it is", (): void => {
  assert.deepEqual(nearestClearFurnishingRect(UNIT, ROOM, PILLAR, { x: 2, z: 2 }), { x: 2, z: 2 });
});

test("moves a blocked request to the nearest touching origin, ties to the lesser x then z", (): void => {
  // From the pillar's centre each side is 1.5 m away; the west side has the least x.
  assert.deepEqual(nearestClearFurnishingRect(UNIT, ROOM, PILLAR, { x: 5, z: 5 }), { x: 3.5, z: 5 });
  // Off centre the nearest side wins outright.
  assert.deepEqual(nearestClearFurnishingRect(UNIT, ROOM, PILLAR, { x: 5, z: 5.75 }), { x: 5, z: 6.5 });
});

test("pulls a request outside the room back inside it", (): void => {
  assert.deepEqual(nearestClearFurnishingRect(UNIT, ROOM, new Map(), { x: -3, z: 12 }), { x: 0.5, z: 9.5 });
});

test("finds no origin when the box is wider than the room or every origin is blocked", (): void => {
  assert.equal(nearestClearFurnishingRect({ minX: -6, maxX: 6, minZ: -1, maxZ: 1 }, ROOM, new Map(), { x: 5, z: 5 }), null);
  assert.equal(nearestClearFurnishingRect(UNIT, ROOM, new Map([["floor", ROOM]]), { x: 5, z: 5 }), null);
});
