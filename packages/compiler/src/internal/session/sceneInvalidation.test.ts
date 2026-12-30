import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerStaging,
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartScene,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCompilerFamilies } from "../../session";
import { cubeModel } from "../test/saloonRooms";
import { createSession } from "./createSession";
import { productionServices } from "./productionServices";

/** Switch the carrier without changing the declarations of the three bodies or their initial frames. */
function scene(carrier: "left" | "right"): IAutoMoviePartScene {
  const frame = (x: number, y: number) => ({ xyz: [x, y, 0], xyzw: [0, 0, 0, 1] }) as const;
  const model = (id: string) => ({ type: "reference", target: "part-model", id }) as const;
  return {
    space: {
      type: "space", id: "dock",
      places: [
        { name: "left", frame: frame(-2, 0), use: { part: model("lift") } },
        { name: "right", frame: frame(2, 0), use: { part: model("lift") } },
      ],
      children: [{
        name: "deck",
        repeat: {
          keys: ["near", "far/end"],
          relation: { type: "grid", columns: 2, stepX: 4, stepZ: 4 },
        },
        ride: { part: [carrier] },
        space: {
          type: "space", id: "bay",
          places: [{ name: "box", frame: frame(0, 1), use: { part: model("crate") } }],
        },
      }],
    },
    bodies: [
      { id: "left", rig: model("lift"), fixed: true, replaces: { path: ["left"], iterations: [] } },
      { id: "right", rig: model("lift"), fixed: true, replaces: { path: ["right"], iterations: [] } },
      { id: "cargo", rig: model("crate"), replaces: { path: ["deck", "box"], iterations: [1] } },
    ],
    body: "cargo", seconds: 1, bindings: [], attachments: [], statements: [],
    gravity: { x: 0, y: 0, z: 0 },
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    request: { ports: ["side"], controls: [] },
  };
}

test.each([0, Infinity])("repeated placements retain the selected carrier and edited part at capacity %s", (capacity) => {
  const observed: { request: IAutoMovieCompilerStaging.IRequest; motion: IAutoMovieStagedMotion }[] = [];
  const session = createSession({ capacity }, {
    ...productionServices,
    staging(registry, host) {
      const install = productionServices.staging(registry, host);
      return (request) => {
        const staging = install(request);
        return {
          ...staging,
          compile(input) {
            const answer = staging.compile(input);
            if (answer.value) observed.push({ request: input, motion: answer.value.motion });
            return answer;
          },
        };
      };
    },
  });
  const rigs: string[] = [];
  const db = session.database;
  const live = session.open("");
  const dock = (carrier: "left" | "right"): IAutoMovieEnvironmentDeclaration => ({
    type: "environment", id: "dock", entries: [], space: scene(carrier).space,
  });
  function products(view: IAutoMovieCompilerFamilies, layout: IAutoMovieCompiledEnvironment) {
    const display = view.environment.display(layout);
    const world = view.environment.collisionWorld(layout);
    const routes = view.environment.routeGraph(layout);
    const sights = view.environment.sights(layout);
    assert.ok(display.success && world.success && routes.success && sights.success);
    assert.ok(display.value.length > 0);
    return { display, world, routes, sights };
  }
  function expected(carrier: "left" | "right", size: number) {
    const fresh = createSession({ capacity: 0 }, productionServices);
    try {
      assert.ok(fresh.database.submit("", [cubeModel("lift", 1), cubeModel("crate", size), dock(carrier)]).success);
      const view = fresh.open("");
      const layout = view.environment.compile("dock");
      assert.ok(layout.success);
      return structuredClone(products(view, layout.value));
    } finally {
      fresh.database.close();
    }
  }
  function check(view: IAutoMovieCompilerFamilies, carrier: "left" | "right", size: number) {
    const layout = view.environment.compile("dock");
    assert.ok(layout.success, JSON.stringify(layout.success || layout.errors));
    const boxes = layout.value.placements.filter(({ path }) => path.at(-1) === "box");
    assert.deepEqual(boxes.map(({ path }) => path), [
      ["deck", "near", "box"], ["deck", "far/end", "box"],
    ]);
    for (const { bounds } of boxes) {
      assert.ok(bounds);
      assert.equal(bounds.max.x - bounds.min.x, size);
    }
    const result = view.parts.scene(scene(carrier));
    assert.ok(result.success, JSON.stringify(result.success || result.errors));
    try {
      const pose = result.value.sample(0);
      assert.ok(pose.success);
      assert.equal(pose.value.ports.side!.xyz[2], -size / 2);
      const { motion } = observed.at(-1)!;
      const ride = motion.relations.find(({ statement }) => statement.path[0] === "__part_ride_cargo");
      assert.ok(ride && ride.a.type === "fixed" && ride.b.type === "fixed");
      assert.equal(motion.bodies[ride.a.body]!.id, carrier);
      assert.equal(motion.bodies[ride.b.body]!.id, "cargo");
      rigs.push(motion.bodies[ride.b.body]!.rig.digest);
      return result.value;
    } catch (error) {
      result.value.close();
      throw error;
    }
  }
  try {
    assert.ok(db.submit("", [cubeModel("lift", 1), cubeModel("crate", 0.25), dock("left")]).success);
    const pin = session.pin("");
    let released = false;
    const retained = pin.environment.compile("dock");
    assert.ok(retained.success);
    const first = check(live, "left", 0.25);
    try {
      const start = first.sample(0);
      assert.ok(db.submit("", { update: [dock("right")] }).success);
      check(live, "right", 0.25).close();
      assert.deepEqual(observed[0]!.request, observed[1]!.request);
      // A direct read of the very same staging has no implicit carrier.
      const direct = live.staging.compile(observed[0]!.request);
      assert.ok(direct.value);
      assert.equal(direct.value.motion.relations.length, 0);
      assert.ok(db.submit("", { update: [cubeModel("crate", 0.5)] }).success);
      check(live, "right", 0.5).close();
      const changed = live.environment.compile("dock");
      assert.ok(changed.success);
      const current = expected("right", 0.5);
      assert.deepEqual(products(live, changed.value), current);
      const held = check(pin, "left", 0.25);
      try {
        pin.release();
        released = true;
        const stale = pin.environment.compile("dock");
        assert.ok(!stale.success && stale.errors[0].kind === "stale");
        assert.deepEqual(held.sample(0.75), first.sample(0.75));
        // First display of the old occurrence happens after releasing its source.
        const original = expected("left", 0.25);
        assert.deepEqual(products(live, retained.value), original);
        assert.notDeepEqual(current.display, original.display);
        assert.ok(db.submit("", { update: [cubeModel("crate", 0.25), dock("left")] }).success);
        check(live, "left", 0.25).close();
        const restored = live.environment.compile("dock");
        assert.ok(restored.success);
        assert.deepEqual(products(live, restored.value), original);
        assert.deepEqual(products(live, changed.value), current);
        assert.deepEqual(held.sample(0), start);
      } finally {
        held.close();
      }
      // Only the edited crate changes its rig. A carrier change alone leaves it intact.
      assert.notEqual(rigs[2], rigs[0]);
      assert.deepEqual(rigs, [rigs[0], rigs[0], rigs[2], rigs[0], rigs[0]]);
      assert.deepEqual(first.sample(0), start);
    } finally {
      first.close();
      if (!released) pin.release();
    }
  } finally {
    db.close();
  }
});
