import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import {
  AutoMovieEnvironmentSpine,
  AutoMovieEnvironmentSpace,
} from "../../index";
import { createWorkCounter } from "./place-changes/createWorkCounter";

const AT = (x: number, y = 0, z = 0) => ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] }) as const;
const leaf: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.4, height: 0.4, depth: 0.4 },
    color: "#8a7a68",
    roughness: 0.5,
    weight: { type: "measured", kg: 5 },
  },
  ports: { mount: { frame: AT(0, -0.2), accepts: "base" } },
  sites: { foot: { frame: AT(0, -0.2), surface: { type: "point" } } },
};

function doorCell(doorX = 0, width = 0.4, missing = false): IAutoMoviePartSpace {
  const part: IAutoMoviePartLeaf = {
    ...leaf,
    element: { ...leaf.element, shape: { type: "box", width, height: 0.4, depth: 0.4 } },
  };
  return {
    type: "space",
    id: "unit",
    places: [
      {
        name: "door",
        frame: AT(doorX),
        use: { part: missing ? { type: "reference", target: "part-model", id: "absent" } : part },
      },
      { name: "sibling", frame: AT(4), use: { part: leaf } },
    ],
  };
}

function repeatedEnv(
  keys: readonly string[],
  nearDoorX = 0,
  nearWidth = 0.4,
  missing = false,
): IAutoMovieEnvironmentDeclaration {
  return {
    type: "environment",
    id: "hotel",
    entries: [],
    space: AutoMovieEnvironmentSpace.compose({
      id: "building",
      places: [],
      children: [{
        name: "wing",
        space: doorCell(),
        repeat: {
          keys,
          relation: { type: "chain", step: AT(10) },
          byKey: { near: { space: doorCell(nearDoorX, nearWidth, missing) } },
        },
      }],
    }),
  };
}

function read(compiler: AutoMovieCompiler, declaration: IAutoMovieEnvironmentDeclaration) {
  const result = compiler.environment.compile(declaration);
  assert.ok(result.value);
  const env = result.value;
  const display = compiler.environment.display(env);
  const world = compiler.environment.collisionWorld(env);
  const routes = compiler.environment.routeGraph(env);
  assert.ok(display.success && world.success && routes.success);
  return {
    success: result.success,
    errors: result.success ? [] : result.errors,
    warnings: result.warnings ?? [],
    placements: env.placements.map(({ id, path, iterations, frame, bounds }) => ({ id, path, iterations, frame, bounds })),
    draws: display.value.map(({ placement }) => placement),
    shapes: [...world.value.anchored, ...world.value.movable].map(({ entryId, id }) => ({ entryId, id })),
    routes: routes.value.links.map(({ connectorId, from, to }) => ({ connectorId, from, to })),
  };
}

test("one repeated door edit changes only that occurrence fresh and retained", () => {
  using retained = new AutoMovieCompiler();
  const before = read(retained, repeatedEnv(["near", "far"]));
  assert.deepEqual(before.errors, []);
  assert.deepEqual(before.placements.map(({ path }) => path.join("/")), [
    "wing/near/door", "wing/near/sibling", "wing/far/door", "wing/far/sibling",
  ]);
  assert.equal(before.draws.length, 4);
  assert.equal(new Set(before.draws).size, 4);
  const farBefore = before.placements.filter(({ path }) => path[1] === "far");
  const edited = read(retained, repeatedEnv(["near", "far"], 2, 0.8));
  assert.deepEqual(edited.errors, []);
  const near = edited.placements.find(({ path }) => path.join("/") === "wing/near/door")!;
  assert.equal(near.frame.position.x, 2);
  assert.ok(Math.abs(near.bounds!.max.x - near.bounds!.min.x - 0.8) < 1e-9);
  assert.deepEqual(edited.placements.filter(({ path }) => path[1] === "far"), farBefore);
  assert.deepEqual(edited.draws, before.draws);
  const farShapes = (shot: typeof before) => shot.shapes.filter(({ entryId }) => entryId.includes("/far/"));
  assert.deepEqual(farShapes(edited), farShapes(before));
  assert.deepEqual(edited.routes, before.routes);
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, repeatedEnv(["near", "far"], 2, 0.8)), edited);
  assert.deepEqual(read(retained, repeatedEnv(["near", "far"])), before);
});

test("an earlier reader retains its occurrence identities through reorder, failure and undo", () => {
  using owner = new AutoMovieCompiler();
  const original = repeatedEnv(["near", "far"]);
  const held = owner.environment.compile(original);
  assert.ok(held.success);
  const snapshot = () => {
    const display = owner.environment.display(held.value);
    const collisions = owner.environment.collisionWorld(held.value);
    assert.ok(display.success && collisions.success);
    return {
      placements: held.value.placements.map(({ id, path, iterations, frame }) => ({ id, path, iterations, frame })),
      draws: display.value.map(({ placement }) => placement),
      shapes: [...collisions.value.anchored, ...collisions.value.movable].map(({ entryId, id }) => ({ entryId, id })),
    };
  };
  const before = structuredClone(snapshot());
  assert.equal(before.draws.length, 4);
  assert.deepEqual(before.placements.map(({ iterations }) => iterations), [[0], [0], [1], [1]]);
  for (const declaration of [
    repeatedEnv(["far", "near"], 1), repeatedEnv(["near", "far"], 0, 0.4, true), original,
  ]) {
    using fresh = new AutoMovieCompiler();
    assert.deepEqual(read(owner, declaration), read(fresh, declaration));
    assert.deepEqual(snapshot(), before);
  }
});

test("renamed, reordered, omitted and faulty occurrences keep valid siblings drawable", () => {
  using retained = new AutoMovieCompiler();
  const base = read(retained, repeatedEnv(["near", "far"]));
  const renamed = read(retained, repeatedEnv(["front", "back"]));
  assert.deepEqual(renamed.errors, []);
  assert.deepEqual(renamed.placements.map(({ path }) => path.join("/")), [
    "wing/front/door", "wing/front/sibling", "wing/back/door", "wing/back/sibling",
  ]);
  assert.deepEqual(renamed.draws, renamed.placements.map(({ id }) => id));
  const reordered = read(retained, repeatedEnv(["far", "near"]));
  assert.deepEqual(reordered.errors, []);
  assert.deepEqual(reordered.placements.map(({ path }) => path.join("/")), [
    "wing/far/door", "wing/far/sibling", "wing/near/door", "wing/near/sibling",
  ]);
  assert.deepEqual(reordered.draws, reordered.placements.map(({ id }) => id));
  const omitted = read(retained, repeatedEnv(["near"]));
  assert.deepEqual(omitted.errors, []);
  assert.deepEqual(omitted.placements.map(({ path }) => path.join("/")), ["wing/near/door", "wing/near/sibling"]);
  assert.deepEqual(omitted.draws, omitted.placements.map(({ id }) => id));
  const faulty = read(retained, repeatedEnv(["near", "far"], 0, 0.4, true));
  assert.equal(faulty.success, false);
  assert.ok(faulty.errors.some(({ reason }) => reason.includes("absent")), JSON.stringify(faulty.errors));
  const nearSibling = faulty.placements.find(({ path }) => path.join("/") === "wing/near/sibling");
  const farDoor = faulty.placements.find(({ path }) => path.join("/") === "wing/far/door");
  assert.ok(nearSibling && farDoor);
  assert.ok(faulty.draws.includes(nearSibling.id));
  assert.ok(faulty.draws.includes(farDoor.id));
  using fresh = new AutoMovieCompiler();
  assert.deepEqual(read(fresh, repeatedEnv(["near", "far"], 0, 0.4, true)), faulty);
  assert.deepEqual(read(retained, repeatedEnv(["near", "far"])), base);
});

test("repeated definitions share one layout and keep distinct placement, draw and collision identities at N and 2N", () => {
  const make = (keys: readonly string[]) => repeatedEnv(keys);
  for (const keys of [["near", "far"], ["near", "far", "left", "right"]] as const) {
    const counted = createWorkCounter();
    using owner = counted.compiler;
    const shot = read(owner, make(keys));
    assert.deepEqual(shot.errors, []);
    const work = counted.take("environment.");
    for (const name of ["environment.layout", "environment.elements", "environment.solids"])
      assert.ok((work[name] ?? 0) <= 1, JSON.stringify(work));
    assert.deepEqual(read(owner, make(keys)), shot);
    assert.deepEqual(counted.take("environment."), {});
    const editedShot = read(owner, repeatedEnv(keys, 2, 0.8));
    const editWork = counted.take("environment.");
    for (const name of ["environment.layout", "environment.elements", "environment.solids"])
      assert.ok((editWork[name] ?? 0) <= 1, JSON.stringify(editWork));
    assert.deepEqual(read(owner, make(keys)), shot);
    const undoWork = counted.take("environment.");
    for (const name of ["environment.layout", "environment.elements", "environment.solids"])
      assert.ok((undoWork[name] ?? 0) <= 1, JSON.stringify(undoWork));
    assert.notDeepEqual(editedShot.placements, shot.placements);
    assert.equal(shot.placements.length, keys.length * 2);
    assert.equal(new Set(shot.placements.map(({ id }) => id)).size, keys.length * 2);
    assert.equal(new Set(shot.placements.map(({ path }) => path.join("/"))).size, keys.length * 2);
    assert.equal(new Set(shot.draws).size, keys.length * 2);
    assert.equal(shot.shapes.filter(({ entryId }) => entryId.includes("/door")).length, keys.length);
    assert.equal(shot.shapes.filter(({ entryId }) => entryId.includes("/sibling")).length, keys.length);
    // A fresh compiler with one environment declaration per occurrence is the control:
    // it must perform more layouts than the shared-definition session.
    const controlLayouts: string[] = [];
    const controlElements: string[] = [];
    using separate = new AutoMovieCompiler({
      observe(event) {
        if (event.type !== "execute") return;
        if (event.name === "environment.layout") controlLayouts.push(event.name);
        if (event.name === "environment.elements") controlElements.push(event.name);
      },
    });
    for (const key of keys) {
      const single = read(separate, repeatedEnv([key]));
      assert.deepEqual(single.errors, []);
    }
    assert.equal(controlLayouts.length, keys.length);
    assert.equal(controlElements.length, keys.length);
    assert.ok(controlLayouts.length > (work["environment.layout"] ?? 0));
    assert.ok(controlElements.length > (work["environment.elements"] ?? 0));
  }
});

test("a repeated spine shares one layout across N and 2N cells while keeping cell paths", () => {
  for (const keys of [["a", "b"], ["a", "b", "c", "d"]] as const) {
    const counted = createWorkCounter();
    using owner = counted.compiler;
    const space = AutoMovieEnvironmentSpine.compose({
      id: "line",
      cells: { name: "row", keys, space: doorCell() },
      spacing: 2,
      course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 * (keys.length - 1) }] },
    });
    const result = owner.environment.compile({ type: "environment", id: "yard", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const work = counted.take("environment.");
    assert.ok((work["environment.layout"] ?? 0) <= 1, JSON.stringify(work));
    assert.ok((work["environment.elements"] ?? 0) <= 1, JSON.stringify(work));
    assert.deepEqual(
      result.value!.placements.filter(({ path }) => path.at(-1) === "door").map(({ path }) => path[1]),
      keys,
    );
    const repeat = owner.environment.compile({ type: "environment", id: "yard", entries: [], space });
    assert.ok(repeat.success);
    assert.deepEqual(counted.take("environment."), {});
  }
});
