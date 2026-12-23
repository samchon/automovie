import { AutoMovieGeometryWorld } from "@automovie/geometry";
import type { IAutoMovieGeometryMeasurementInput, IAutoMovieGeometryResultGround } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureGeometryGround } from "./measureGeometryGround";
import { prepareGeometryGround } from "./prepareGeometryGround";

const slab = (id: string, height: number, length: number, walkable: boolean) => AutoMovieGeometryWorld.ramp({
  id, from: { x: 0, z: 0 }, to: { x: 0, z: length }, width: 4, baseHeight: height, rise: 0, walkable,
});
const world = { landmarks: [], routes: [], surfaces: [slab("road", 0, 20, true), slab("bridge", 5, 10, false)] };

function ground(z: number): IAutoMovieGeometryResultGround {
  const props = { design: { world } } as unknown as IAutoMovieGeometryMeasurementInput;
  const result = measureGeometryGround(props, { query: "ground", point: { x: 0, z } });
  assert.ok(result.success && result.value.kind === "ground");
  return result.value;
}

test("a bridge and the road under it both answer, and a point over nothing has no surface", (): void => {
  const road = { surface: "road", height: 0, walkable: true };
  const bridge = { surface: "bridge", height: 5, walkable: false };
  assert.deepEqual(ground(5), { kind: "ground", ...road, surfaces: [road, bridge] });
  assert.deepEqual(ground(15), { kind: "ground", ...road, surfaces: [road] });
  assert.deepEqual(ground(50), { kind: "ground", height: 0, surface: null, walkable: false, surfaces: [] });
});

test("who stands on the bridge is measured against the bridge", (): void => {
  const read = prepareGeometryGround(world);
  assert.equal(read({ x: 0, z: 5 }, 4).surface, "bridge");
  assert.equal(read({ x: 0, z: 5 }, 1).surface, "road");
  assert.equal(read({ x: 0, z: 5 }).surface, "road");
});
