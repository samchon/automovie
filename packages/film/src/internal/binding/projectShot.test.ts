import type { IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { projectShot } from "./projectShot";

const shot = { type: "shot", id: "wide", name: null, scene: { type: "reference", target: "scene", id: "yard" }, subjects: [] };

/** Project the shot of a module that holds the given declarations. */
function project(members: readonly { type: string; id: string }[]): ReturnType<typeof projectShot> {
  const context = {
    index: () => [],
    member(target: string, id: string, scope: readonly IAutoMovieCompilerOwner[] = []) {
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
  { id: "third", rig: { type: "reference", target: "environment", id: "court" }, replaces: door },
] };

test("every body of a staging is a subject, and one with a pictured declaration has a model", (): void => {
  const { value: result } = project([shot, staged, staging, { type: "environment", id: "court" }, { type: "model", id: "shared" }]);
  assert.ok(result);
  assert.deepEqual(result.environment, { target: "environment", id: "court", scope: [] });
  assert.deepEqual(result.performers, ["first", "second", "third"]);
  assert.deepEqual(result.models, [{ id: "first", selection: { target: "model", id: "shared", scope: [] } }]);
  assert.deepEqual(result.staging, { selection: { target: "staging", id: "work", scope: [] }, tolerance,
    replaces: new Map([["third", door]]) });
});

test("a scene without its staging has nothing to show, and one without its environment is read without it", (): void => {
  for (const [scene, value] of [[staged, "work"], [{ type: "scene", id: "yard" }, "yard"]] as const) {
    const alone = project([shot, scene]);
    assert.ok(!alone.success);
    assert.equal(alone.value, null);
    assert.deepEqual(alone.errors.map((error) => [error.segments, error.value]), [[["scene", "staging"], value]]);
  }
  const bare = project([shot, staged, staging]);
  assert.ok(!bare.success && bare.value);
  assert.deepEqual(bare.errors.map(({ segments, value }) => [segments, value]), [[["scene", "environment"], "court"]]);
  assert.equal(bare.value.environment, null);
  assert.deepEqual(bare.value.performers, ["first", "second", "third"]);
});
