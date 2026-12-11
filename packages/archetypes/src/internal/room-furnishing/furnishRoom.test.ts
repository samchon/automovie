import assert from "node:assert/strict";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { test } from "vitest";
import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
  IAutoMovieFurnishingLayout,
  IAutoMovieModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { furnishRoom } from "./furnishRoom";
import type { IFurnishRoomGrid } from "./IFurnishRoomGrid";

const CONTEXT: IAutoMovieEnvironmentModule.IContext = {
  id: "hall",
  seed: undefined,
  frame: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  anchor: (id: string) => {
    throw new Error(`no anchor ${id}`);
  },
};
const STOOL: IAutoMovieModel = {
  id: "stool",
  name: null,
  origin: "generated",
  parts: [],
  skeleton: null,
  body: null,
  materials: [],
  asset: null,
};
// A 10 m by 6 m room with 1 m aisles holds 4 columns and 2 rows of unit stools.
const LAYOUT: IAutoMovieFurnishingLayout = { room: { width: 10, depth: 6 }, aisle: 1 };
const grid = (count: number): IFurnishRoomGrid => ({
  count,
  capacity: "stools",
  prefix: "seat",
  group: [
    {
      role: "",
      model: STOOL,
      bounds: { min: { x: -0.5, y: 0, z: -0.5 }, max: { x: 0.5, y: 1, z: 0.5 } },
      x: 0,
      z: 0,
      heading: 0,
    },
  ],
});
/** The room-frame translation of a furnished role, which must exist. */
function anchor(result: IAutoMovieEnvironmentContribution, role: string): IAutoMovieVector3 {
  const frame = result.anchors?.[role];
  assert.ok(frame, `no anchor ${role}`);
  return frame.translation;
}
const at = (layout: IAutoMovieFurnishingLayout, count: number, role: string): [number, number] => {
  const { x, z } = anchor(requireArchetypeFixture(furnishRoom(CONTEXT, { layout, grid: grid(count) })), role);
  return [x, z];
};

test("lays groups slot by slot, an aisle from the walls and between groups", (): void => {
  const result = requireArchetypeFixture(furnishRoom(CONTEXT, { layout: LAYOUT, grid: grid(5) }));
  const slots = [1, 2, 3, 4, 5].map((i) => anchor(result, `seat-${i}`));
  assert.deepEqual(
    slots.map(({ x, z }) => [x, z]),
    [
      [-3.5, -1.5],
      [-1.5, -1.5],
      [0.5, -1.5],
      [2.5, -1.5],
      [-3.5, 0.5],
    ],
  );
  assert.equal(result.models?.length, 5);
  assert.deepEqual(
    result.set?.map((piece) => piece.node),
    ["hall/seat-1", "hall/seat-2", "hall/seat-3", "hall/seat-4", "hall/seat-5"],
  );
});

test("refuses one group past the grid's capacity with the count that fits", (): void => {
  assert.doesNotThrow(() => requireArchetypeFixture(furnishRoom(CONTEXT, { layout: LAYOUT, grid: grid(8) })));
  assert.throws(() => furnishRoom(CONTEXT, { layout: LAYOUT, grid: grid(9) }), {
    domain: "archetype",
    axis: "stools",
    value: 9,
    feasible: { kind: "range", minimum: 1, maximum: 8, unit: "" },
    reason: "cannot fit 9 groups (8 available)",
  });
  assert.throws(() => furnishRoom(CONTEXT, { layout: { room: { width: 2, depth: 2 }, aisle: 1 }, grid: grid(1) }), {
    feasible: { kind: "alternatives", values: [] },
  });
});

test("refuses a count below one", (): void => {
  assert.throws(() => furnishRoom(CONTEXT, { layout: LAYOUT, grid: grid(0) }), {
    axis: "stools",
    feasible: { kind: "range", minimum: 1, maximum: null, unit: "" },
  });
});

test("skips a slot a keep-clear area enters", (): void => {
  const layout = { ...LAYOUT, keepClear: { door: { x: -4, z: -2, width: 1, depth: 1 } } };
  assert.deepEqual(at(layout, 1, "seat-1"), [-1.5, -1.5]);
  // A box touching the area's edge stays.
  const touching = { ...LAYOUT, keepClear: { door: { x: -5, z: -3, width: 1, depth: 1 } } };
  assert.deepEqual(at(touching, 1, "seat-1"), [-3.5, -1.5]);
});

test("refuses a keep-clear area that is empty or leaves the room", (): void => {
  for (const area of [
    { x: 0, z: 0, width: 0, depth: 1 },
    { x: 4.5, z: 0, width: 1, depth: 1 },
  ])
    assert.throws(() => furnishRoom(CONTEXT, { layout: { ...LAYOUT, keepClear: { door: area } } }), {
      axis: "keepClear.door",
      fix: "give it a positive width and depth with x from -5 to 5 and z from -3 to 3, the useful room's bounds",
    });
});

test("keeps an override where given and lays the other groups around it", (): void => {
  const layout = { ...LAYOUT, overrides: { "seat-2": { at: { x: -3.5, z: -1.5 } } } };
  assert.deepEqual(at(layout, 2, "seat-2"), [-3.5, -1.5]);
  assert.deepEqual(at(layout, 2, "seat-1"), [-1.5, -1.5]);
});

test("refuses an override into a keep-clear area, naming both", (): void => {
  const layout = { ...LAYOUT, keepClear: { swing: { x: -4, z: -2, width: 1, depth: 1 } }, overrides: { "seat-2": { at: { x: -3.5, z: -1.5 } } } };
  assert.throws(() => furnishRoom(CONTEXT, { layout, grid: grid(2) }), (error: unknown): boolean => {
    const message: string = String(error instanceof Error ? error.message : error) + JSON.stringify(error);
    return message.includes("overrides.seat-2") && message.includes("keepClear.swing");
  });
});

test("refuses an override naming no furnished role, listing the roles", (): void => {
  assert.throws(
    () => furnishRoom(CONTEXT, { layout: { ...LAYOUT, overrides: { "seat-3": { at: { x: 0, z: 0 } } } }, grid: grid(2) }),
    { axis: "overrides.seat-3", feasible: { kind: "alternatives", values: ["seat-1", "seat-2"] } },
  );
});

test("refuses a room or aisle without positive size", (): void => {
  for (const layout of [
    { room: { width: 0, depth: 6 } },
    { room: { width: 10, depth: -1 } },
    { room: { width: 10, depth: 6 }, aisle: 0 },
  ])
    assert.throws(() => furnishRoom(CONTEXT, { layout }), /hall room and aisle need positive dimensions/);
});

test("composes each anchor with the host frame after fitting in the host's own frame", (): void => {
  const s: number = Math.SQRT1_2;
  const turned = { ...CONTEXT, frame: { ...CONTEXT.frame, translation: { x: 10, y: 0, z: 0 }, rotation: { x: 0, y: s, z: 0, w: s } } };
  const translation = anchor(requireArchetypeFixture(furnishRoom(turned, { layout: LAYOUT, grid: grid(1) })), "seat-1");
  // A quarter turn about +Y carries local (-3.5, 0, -1.5) to (-1.5, 0, 3.5).
  assert.ok(Math.abs(translation.x - 8.5) <= 1e-12 && Math.abs(translation.z - 3.5) <= 1e-12, JSON.stringify(translation));
});
