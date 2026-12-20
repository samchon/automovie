import { nclose } from "@automovie/config";
import type { IAutoMovieCompilerQueryContext as Context, IAutoMovieEntity, IAutoMovieMotionMovementDrawn, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareDrawn } from "./prepareDrawn";
import { rigidReader } from "./rigidReader";

const rest: IAutoMovieTransform = { translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
const load: IAutoMovieEntity = { id: "sled", profile: null, slots: [], effectors: [], bodies: [],
  rig: { id: "sled", bones: [{ bone: "body", parent: null, joint: { type: "fixed" }, rest }] },
  sites: ["hook", "foot", "handle"].map((id, i) => ({ id, link: "body", affordance: {
    id, kind: "socket", extent: null, frame: { ...rest, translation: { x: i === 2 ? 1 : 0, y: i === 1 ? -1 : 0, z: 0 } },
  } })) };
const movement: Context.IData<IAutoMovieMotionMovementDrawn> = {
  type: "drawn", model: { type: "reference", target: "model", id: "sled" },
  coupling: "hook", site: "hook", rests: ["foot"], leader: { type: "entity" },
  length: 5, ground: { type: "plane", height: 0 },
  works: [{ start: 1, end: 3, site: "foot", depth: 0.5, entry: 1 }],
};

test("a taut load rests, cuts by distance and lifts at the exact end of work", () => {
  const leader = rigidReader(load, 0, 4, [], (z) => ({ position: { x: 0, y: 4, z }, rotation: rest.rotation }))!;
  const body = prepareDrawn(movement, leader, load);
  for (const [t, depth] of [[3, 0], [1.5, 0.25], [2, 0.5], [0, 0], [1, 0]] as const) {
    const hook = body.frame("site", "hook", t)!.position;
    assert.ok(nclose(Math.hypot(hook.x, hook.y - 4, hook.z - t), 5));
    assert.ok(nclose(body.frame("site", "foot", t)!.position.y, -depth));
  }
  assert.ok(nclose(body.pose(-1).root.position.z, -4));
  const tilted = prepareDrawn({ ...movement, rests: ["foot", "handle"] }, leader, load);
  for (const site of ["foot", "handle"]) assert.ok(nclose(tilted.frame("site", site, 0)!.position.y, 0));
  assert.throws(() => prepareDrawn({ ...movement, length: 2 }, leader, load), RangeError);
  assert.throws(() => prepareDrawn({ ...movement, ground: undefined }, leader, load), RangeError);
  assert.throws(() => prepareDrawn({ ...movement, rests: ["missing"] }, leader, load), RangeError);
});
