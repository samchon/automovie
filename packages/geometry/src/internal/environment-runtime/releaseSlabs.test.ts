import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { digestTestContent } from "../test/model/digestTestContent";
import { installEnvironment } from "./installEnvironment";

function hall(width: number, duplicate = false, open = false) {
  const outline = { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 } as const;
  const panel = {
    id: "panel", densityKgPerM3: 2000,
    outline: [{ x: 1, y: 1 }, { x: 1 + width, y: 1 }, { x: 1 + width, y: 2 }, { x: 1, y: 2 }],
  };
  const decl: IAutoMovieEnvironmentDeclaration = {
    type: "environment", id: "yard", entries: [{
      type: "place", id: "hall", content: {
        type: "building", wallThickness: 0.2, slabThickness: 0.2, finish: { color: "#aaaaaa" },
        levels: [{
          id: "ground", height: 3, open, rooms: [
            { id: "room", outline },
            ...(open ? [{ id: "next", outline: { ...outline, x: 4 } }] : []),
          ],
          floor: { releases: duplicate ? [panel, { ...panel, id: "overlap" }] : [panel] },
          ...(open ? {} : { ceiling: { releases: [panel] } }),
        }],
        roofs: [{ id: "cover", outline: { ...outline, width: open ? 8 : 4 },
          slopes: { "-z": 0.25 }, thickness: 0.2, releases: [panel] }],
      },
    }],
  };
  const ctx = {
    digest: digestTestContent,
    member: (_: string, id: string) => ({ id, field: (key: string) => key === "entries" ? { value: decl.entries } : undefined }),
  };
  const registry = {
    register: (def: { execute: (c: unknown, input: unknown) => unknown }) =>
      (_: unknown, input: unknown) => def.execute(ctx, input),
  } as unknown as IAutoMovieCompilerRegistry;
  return installEnvironment(registry)({
    run: (_: unknown, ask: (c: unknown) => unknown) => ask(ctx),
  } as unknown as IAutoMovieCompilerRequest);
}

test("lifting a slab removes its support and leaves the retained room and other panels intact", () => {
  const env = hall(2);
  const rest = env.compile("yard");
  assert.ok(rest.success, JSON.stringify(rest.success ? [] : rest.errors));
  const pieces = rest.value.placements.filter((p) => p.release);
  assert.deepEqual(pieces.map((p) => p.release!.massKg), [800, 800, 800]);
  assert.deepEqual(pieces.map((p) => p.release!.mass?.mass), [800, 800, 800]);
  const floor = pieces.find((p) => p.path.includes("floor"))!;
  const mass = floor.release!.mass!;
  assert.ok(Math.abs(mass.moments.y - 800 * (4 + 1) / 12) < 1e-9);
  const spaceId = rest.value.spaces.find((s) => s.path.includes("room"))!.id;
  const ground = (environment: IAutoMovieCompiledEnvironment, x: number) =>
    env.ground({ environment, spaceId, x, z: 1.5 }).value?.height;
  assert.equal(ground(rest.value, 1.5), 0);
  for (const piece of pieces) {
    const released = [piece.id];
    const draws = (environment: IAutoMovieCompiledEnvironment) =>
      env.display(environment).value!.filter((d) => d.placement === piece.id);
    const solids = (environment: IAutoMovieCompiledEnvironment) =>
      env.collisionWorld(environment).value!.anchored.filter((s) => s.entryId === piece.id);
    assert.equal(draws(rest.value).length, 1);
    assert.equal(solids(rest.value).filter((s) => s.partId !== null).length, 1);
    const pose = env.pose({ environment: rest.value, states: [], released });
    assert.ok(pose.success, JSON.stringify(pose.success ? [] : pose.errors));
    assert.deepEqual(pose.value.placements, rest.value.placements.filter((p) => p.id !== piece.id));
    assert.equal(ground(pose.value, 1.5), piece === floor ? undefined : 0);
    assert.equal(ground(pose.value, 0.5), 0);
    assert.deepEqual(draws(pose.value), []);
    assert.deepEqual(solids(pose.value), []);
    const faces = env.roomFaces({ environment: pose.value, spaceId });
    assert.ok(faces.success);
    assert.equal(faces.value.flatMap((face) => face.openings).filter((o) => o.id === piece.id).length,
      piece.path.includes("roofs") ? 0 : 1);
    // A snapshot already delivered the layout findings. A fresh named read must deliver them once.
    assert.deepEqual(env.pose({ environment: pose.value, states: [], released: [] }), { success: true, value: rest.value });
    assert.equal(pose.warnings, undefined);
    assert.ok(rest.warnings?.length);
    assert.deepEqual(hall(2).pose({ environment: "yard", states: [], released }), { ...pose, warnings: rest.warnings });
  }
  assert.equal(ground(rest.value, 1.5), 0);
  const edited = hall(1).compile("yard");
  assert.ok(edited.success);
  assert.deepEqual(edited.value.placements.filter((p) => p.release).map((p) => p.release!.massKg), [400, 400, 400]);
  assert.deepEqual(hall(2).compile("yard"), rest);
});

test("an open storey's roof cut is visible only in the slab face below that cut", () => {
  const env = hall(2, false, true);
  const rest = env.compile("yard");
  assert.ok(rest.success, JSON.stringify(rest.success ? [] : rest.errors));
  const piece = rest.value.placements.find((p) => p.release && p.path.includes("roofs"))!;
  const pose = env.pose({ environment: rest.value, released: [piece.id] });
  assert.ok(pose.success);
  for (const name of ["room", "next"]) {
    const spaceId = rest.value.spaces.find((s) => s.path.includes(name))!.id;
    const result = env.roomFaces({ environment: pose.value, spaceId });
    assert.ok(result.success);
    const holes = result.value.flatMap((face) => face.openings).filter((o) => o.id === piece.id);
    assert.equal(holes.length, name === "room" ? 1 : 0);
    for (const p of holes[0]?.outline ?? []) assert.ok(Math.abs(p.y - 3 - 0.25 * p.z) < 1e-12);
  }
});

test("a second overlapping slab cut has a located fault and leaves its valid sibling", () => {
  const bad = hall(2, true).compile("yard");
  assert.ok(!bad.success && bad.value);
  assert.match(JSON.stringify(bad.errors), /overlap/);
  assert.equal(bad.value.placements.filter((p) => p.release).length, 3);
});
