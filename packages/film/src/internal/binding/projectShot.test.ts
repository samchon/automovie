import type { IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { projectShot } from "./projectShot";

const shot = { type: "shot", id: "wide", name: null, scene: { type: "reference", target: "scene", id: "yard" }, subjects: [] };

/** Project the shot of a module that holds the given declarations. */
function project(members: readonly { type: string; id: string }[], scenes?: string[]): ReturnType<typeof projectShot> {
  const context = {
    index: () => [],
    member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
      if (!scope.length && target === "scene") scenes?.push(id);
      const found = scope.length ? undefined : members.find((item) => item.type === target && item.id === id);
      return found && { field: (name: string) => ({ value: (found as unknown as Record<string, unknown>)[name] }) };
    },
  } as unknown as IAutoMovieCompilerQueryContext;
  return projectShot(context, { target: "shot", id: "wide" });
}

const tolerance = { distance: 0.001, angle: 0.1, time: 0.001 };
const staged = { type: "scene", id: "yard", name: null, environment: { type: "reference", target: "environment", id: "court" },
  staging: { type: "reference", target: "staging", id: "work" } };
const door = { path: ["gate", "door"], iterations: [2] };
const staging = { type: "staging", id: "work", tolerance, bodies: [
  { id: "first", rig: { type: "reference", target: "model", id: "shared" } },
  { id: "second", rig: { type: "rig", id: "own" } },
  { id: "bareRig", rig: { type: "reference", target: "rig", id: "namedRig" } },
  { id: "third", rig: { type: "reference", target: "environment", id: "court" }, replaces: door },
  { id: "floor", rig: { type: "reference", target: "environment", id: "court" } },
] };

test("a body of a staging with a pictured declaration has a model", (): void => {
  const { value: result } = project([shot, staged, staging, { type: "environment", id: "court" }, { type: "model", id: "shared" }]);
  assert.ok(result);
  assert.deepEqual(result.environment, { target: "environment", id: "court", scope: [] });
  assert.deepEqual(result.models, [{ id: "first", selection: { target: "model", id: "shared", scope: [] } }]);
  assert.deepEqual(result.staging, { selection: { target: "staging", id: "work", scope: [] }, tolerance,
    replaces: new Map([["third", door]]), grounds: new Set(["floor"]) });
});

test("any non-structural model reference target projects without a film-owned family table", (): void => {
  const novelStaging = {
    type: "staging",
    id: "work",
    tolerance,
    bodies: [
      { id: "supplied", rig: { type: "reference", target: "supplied-model", id: "prop" } },
      { id: "future", rig: { type: "reference", target: "future-family", id: "widget" } },
    ],
  };
  const { value: result } = project([shot, staged, novelStaging, { type: "environment", id: "court" }]);
  assert.ok(result);
  assert.deepEqual(result.models, [
    { id: "supplied", selection: { target: "supplied-model", id: "prop", scope: [] } },
    { id: "future", selection: { target: "future-family", id: "widget", scope: [] } },
  ]);
});

test("registered subjects named like inherited Object.prototype properties project in full mode and stay skipped in clock mode (#8752)", (): void => {
  for (const kind of ["orchard", "toString", "constructor"] as const) {
    const customStaging = {
      type: "staging",
      id: "work",
      tolerance,
      bodies: [
        { id: "subject", rig: { type: "reference", target: kind, id: "grove" } },
      ],
    };
    const members = [shot, staged, customStaging, { type: "environment", id: "court" }];
    let bodyReads: number = 0;
    const context = {
      index: () => [],
      member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
        const found = scope.length ? undefined : members.find((item) => item.type === target && item.id === id);
        return found && {
          field: (name: string) => {
            if (target === "staging" && name === "bodies") ++bodyReads;
            return { value: (found as unknown as Record<string, unknown>)[name] };
          },
        };
      },
    } as unknown as IAutoMovieCompilerQueryContext;
    const full = projectShot(context, { target: "shot", id: "wide" }, "full");
    assert.ok(full.success);
    assert.deepEqual(full.value.models, [
      { id: "subject", selection: { target: kind, id: "grove", scope: [] } },
    ]);
    assert.equal(bodyReads, 1);

    bodyReads = 0;
    const clock = projectShot(context, { target: "shot", id: "wide" }, "clock");
    assert.ok(clock.success);
    assert.deepEqual(clock.value.models, []);
    assert.equal(bodyReads, 0);
  }
});

/** A scene with the staging `work` that goes on from another one after a second. */
function after(id: string, earlier: string): { type: string; id: string } {
  return { ...staged, id, environment: null, continues: {
    scene: { type: "reference", target: "scene", id: earlier }, at: { type: "second", seconds: 1 } } } as { type: string; id: string };
}

test("the scenes that went before are read from the nearest to the first", (): void => {
  const { value, success } = project([shot, after("yard", "lane"), after("lane", "road"), { ...staged, id: "road" }, staging]);
  assert.ok(success);
  assert.deepEqual(value.before.map(({ scene, staging: { id }, at }) => [scene.id, id, at]),
    [["lane", "work", { type: "second", seconds: 1 }], ["road", "work", { type: "second", seconds: 1 }]]);
});

test("a scene before that does not exist, or a ring, ends the row and is told", (): void => {
  const lost = project([shot, after("yard", "lane"), after("lane", "road"), staging]);
  assert.ok(!lost.success && lost.value);
  assert.deepEqual(lost.value.before.map(({ scene }) => scene.id), ["lane"]);
  assert.deepEqual(lost.errors.map(({ segments, value }) => [segments, value]),
    [[["scene", "continues", "scene", "continues", "scene"], "road"]]);
  const ring = project([shot, after("yard", "lane"), after("lane", "yard"), staging]);
  assert.ok(!ring.success && ring.value);
  assert.deepEqual(ring.value.before.map(({ scene }) => scene.id), ["lane"]);
  assert.deepEqual(ring.errors.map(({ value }) => value), ["yard"]);
});

test("a scene without its staging has nothing to show, and one without its environment is read without it", (): void => {
  const alone = project([shot, staged]);
  assert.ok(!alone.success);
  assert.equal(alone.value, null);
  assert.deepEqual(alone.errors.map(({ segments, value }) => [segments, value]), [[["scene", "staging"], "work"]]);
  const bare = project([shot, staged, staging]);
  assert.ok(!bare.success && bare.value);
  assert.deepEqual(bare.errors.map(({ segments, value }) => [segments, value]), [[["scene", "environment"], "court"]]);
  assert.equal(bare.value.environment, null);
  assert.deepEqual(bare.value.models.map(({ id }) => id), ["first"]);
});

test("projecting a continuation reads each resolved scene once", () => {
  for (const count of [8, 16]) {
    const names = Array.from({ length: count }, (_, i) => i === 0 ? "yard" : String(i));
    const scenes: string[] = [];
    const projected = project([shot, staging, ...names.map((id, i) =>
      i + 1 < count ? after(id, names[i + 1]!) : { ...staged, id, environment: null })], scenes);
    assert.ok(projected.value);
    assert.deepEqual(projected.value.before.map(({ scene }) => scene.id), names.slice(1));
    assert.deepEqual(scenes, names);
  }
});
