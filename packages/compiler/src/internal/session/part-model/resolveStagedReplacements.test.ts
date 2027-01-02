import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { box } from "../../test/box";
import { stillBall } from "../../test/stillBall";

const base = stillBall("pickup");
const { start, ...ball } = base.bodies[0]!;
const ground: IAutoMovieStagingBody = {
  id: "floor", fixed: true, start: start!,
  rig: { type: "reference", target: "environment", id: "yard" },
};
const replaces: IAutoMovieStagingBody.IPlacement = { path: ["a/b"], iterations: [] };
const accepted = { ...replaces, body: ball.id, ground: ground.id };

// Moving a drawing without physics leaves the collision world unchanged.
function yard(x: number): IAutoMovieEnvironmentDeclaration {
  return {
    type: "environment", id: "yard",
    entries: [{
      type: "place", id: "a/b", place: { offset: { x, y: 0, z: 0 } },
      content: { type: "object", model: { type: "reference", target: "model", id: "box" } },
    }],
  };
}

function position(motion: IAutoMovieStagedMotion): number {
  const state = AutoMovieKinematicsMotionPlaying.state({ motion, second: 0, side: "right" });
  assert.ok(state.success);
  const sample = state.value.bodies.find(({ id }) => id === ball.id)?.sample;
  assert.ok(sample?.type === "present");
  return sample.frames[0]!;
}

test("a standalone pickup uses the current rest frame unless a start or continuation supplies it", () => {
  using compiler = new AutoMovieCompiler();
  const staging: IAutoMovieStaging = { ...base, bodies: [{ ...ball, replaces }, ground] };
  assert.ok(compiler.replace([box(), yard(5), staging]).success);
  const first = compiler.staging.motion({ staging: staging.id });
  assert.ok(first.success);
  assert.deepEqual(first.value.replacements, [accepted]);
  assert.equal(position(first.value), 5);
  assert.ok(compiler.update(yard(8)).success);
  const moved = compiler.staging.motion({ staging: staging.id });
  assert.ok(moved.success);
  assert.equal(position(moved.value), 8);
  assert.equal(position(first.value), 5);
  const continued = compiler.staging.motion({
    staging: staging.id, continues: { motion: first.value, second: 1 },
  });
  assert.ok(continued.success);
  assert.equal(position(continued.value), 5);
  assert.ok(compiler.update({ ...base, bodies: [{ ...ball, replaces, start: start! }, ground] }).success);
  const stated = compiler.staging.motion({ staging: staging.id });
  assert.ok(stated.success);
  assert.equal(position(stated.value), 0);
  assert.deepEqual(stated.value.replacements, [accepted]);
});

test("a local ground shadows the root unless the reference explicitly selects it", () => {
  using compiler = new AutoMovieCompiler();
  const scene = { type: "scene", id: "local/site", name: null, environment: yard(7) } as const;
  const staging = { target: "staging", id: base.id, scope: [{ type: scene.type, id: scene.id }] } as const;
  for (const explicit of [false, true, false]) {
    const floor: IAutoMovieStagingBody = explicit
      ? { ...ground, rig: { type: "reference", target: "environment", id: "yard", scope: [] } }
      : ground;
    const local = { ...base, bodies: [{ ...ball, replaces }, floor] };
    assert.ok(compiler.replace([box(), yard(3), { ...scene, staging: local }]).success);
    const result = compiler.staging.motion({ staging });
    assert.ok(result.success);
    assert.deepEqual(result.value.replacements, [accepted]);
    assert.equal(position(result.value), explicit ? 3 : 7);
  }
});

test("rejected ground addresses leave the stated bodies and only the accepted claims", () => {
  using compiler = new AutoMovieCompiler();
  const stated = { ...base.bodies[0]!, replaces };
  const cases = [
    { kind: "reference", bodies: [{ ...stated, replaces: { path: ["a", "b"], iterations: [] } }, ground] },
    { kind: "ambiguous", bodies: [stated, ground, { ...ground, id: "second" }] },
    { kind: "conflict", bodies: [stated, ground, { ...stated, id: "second" }] },
  ] as const;
  for (const { kind, bodies } of cases) {
    assert.ok(compiler.replace([box(), yard(5), { ...base, bodies }]).success);
    const result = compiler.staging.motion({ staging: base.id });
    assert.ok(!result.success && result.value);
    const duplicate = kind === "conflict";
    const faults = result.errors.filter((error) => error.segments.includes("replaces"));
    assert.deepEqual(faults.map((error) => [error.kind, error.segments]), [
      [kind, ["bodies", duplicate ? 2 : 0, "replaces", "path"]],
    ]);
    assert.deepEqual(result.value.replacements, duplicate ? [accepted] : []);
    assert.equal(position(result.value), 0);
    assert.deepEqual(result.value.bodies.map(({ id }) => id), bodies.map(({ id }) => id));
  }
});

test("two retained scoped pickups replay their own masks and positions after a ground edit", () => {
  using compiler = new AutoMovieCompiler();
  const shot = (id: string, x: number) => ({
    type: "scene" as const, id, name: null, environment: yard(x),
    staging: { ...base, bodies: [{ ...ball, replaces }, ground] },
  });
  const request = (id: string) => ({
    staging: { target: "staging", id: base.id, scope: [{ type: "scene", id }] },
  } as const);
  const left = request("one/two");
  const right = request("two");
  assert.ok(compiler.replace([box(), yard(3), shot("one/two", 5), shot("two", 9)]).success);
  const first = compiler.staging.motion(left);
  const second = compiler.staging.motion(right);
  assert.ok(first.success && second.success);
  assert.ok(compiler.update(shot("one/two", 11)).success);
  const edited = compiler.staging.motion(left);
  assert.ok(edited.success);
  assert.deepEqual(compiler.staging.motion(right), second);
  const replay = compiler.staging.motion({ ...left, continues: { motion: first.value, second: 1 } });
  assert.ok(replay.success);
  compiler.close();
  for (const [motion, x] of [
    [second.value, 9], [first.value, 5], [edited.value, 11], [replay.value, 5], [second.value, 9],
  ] as const) {
    assert.deepEqual(motion.replacements, [accepted]);
    assert.equal(position(motion), x);
  }
});
