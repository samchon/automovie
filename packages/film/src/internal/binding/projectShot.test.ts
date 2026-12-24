import type {
  IAutoMovieCompilerOwner, IAutoMovieCompilerQueryContext, IAutoMovieMotionPerformance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBinding } from "./IBinding";
import { projectShot } from "./projectShot";

const frame = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const shot = { type: "shot", id: "wide", name: null, scene: { type: "reference", target: "scene", id: "yard" }, subjects: [] };
const scene = { type: "scene", id: "yard", name: null, performance: { type: "reference", target: "performance", id: "work" } };

/** A context of three declarations and the named shared subjects. */
function bind(
  performance: Pick<IAutoMovieMotionPerformance, "performers" | "props">,
  shared: readonly { type: string; id: string }[] = [],
): Omit<IBinding, "range"> {
  const result = project([shot, scene, { type: "performance", id: "work", ...performance }, ...shared]);
  assert.ok(result.success);
  return result.value;
}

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

type Spawned = Extract<IAutoMovieMotionPerformance.IPerformer["source"], { type: "spawn" }>["subject"];
const FAMILIES: readonly IBinding.Subject[] = ["human", "skin", "model", "supplied-model", "dressing"];

test("a performer and a prop of every family lead to their subject", (): void => {
  for (const target of FAMILIES) {
    const reference = { type: "reference", target, id: "shared" } as Spawned;
    // The binding reads the family and the id of an inline declaration.
    const inline = { type: target, id: "own" } as Spawned;
    const { performers, props, models } = bind({
      performers: [
        { id: "first", source: { type: "spawn", frame, subject: reference } },
        { id: "second", source: { type: "spawn", frame, subject: inline } },
      ] as unknown as IAutoMovieMotionPerformance["performers"],
      props: [{ id: "third", subject: reference }] as unknown as NonNullable<IAutoMovieMotionPerformance["props"]>,
    }, [{ type: target, id: "shared" }]);
    assert.deepEqual([performers, props], [["first", "second"], ["third"]]);
    assert.deepEqual(models, [
      { id: "first", selection: { target, id: "shared", scope: [] } },
      { id: "second", selection: { target, id: "own",
        scope: [{ type: "performance", id: "work" }, { type: "performer", id: "second" }] } },
      { id: "third", selection: { target, id: "shared", scope: [] } },
    ]);
  }
});

test("a placed performer and a prop without a subject name no model of their own", (): void => {
  const { performers, props, models } = bind({
    performers: [{ id: "door", source: { type: "placement", path: ["door"], iterations: [] } }] as unknown as
      IAutoMovieMotionPerformance["performers"],
    props: [{ id: "mark" }] as unknown as NonNullable<IAutoMovieMotionPerformance["props"]>,
  });
  assert.deepEqual([performers, props, models], [["door"], ["mark"], []]);
});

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
  assert.equal(result.performance, null);
  assert.deepEqual(result.environment, { target: "environment", id: "court", scope: [] });
  assert.deepEqual([result.performers, result.props], [["first", "second", "third"], []]);
  assert.deepEqual(result.models, [{ id: "first", selection: { target: "model", id: "shared", scope: [] } }]);
  assert.deepEqual(result.staging, { selection: { target: "staging", id: "work", scope: [] }, tolerance,
    replaces: new Map([["third", door]]) });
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
  assert.deepEqual(bare.value.performers, ["first", "second", "third"]);
});
