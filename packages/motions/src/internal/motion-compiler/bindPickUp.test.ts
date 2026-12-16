import type {
  IAutoMovieMotionDefinition,
  IAutoMovieMotionPickUpBinding,
  IAutoMovieMotionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFactory } from "../../primitives/compiler/AutoMovieMotionFactory";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { compileMotionProgram } from "./compileMotionProgram";

test("a nested pickup waits for demand and publishes its native refusal once", async (): Promise<void> => {
  const scope = AutoMovieMotionFactory.scope("actor", { request: "pickUp" });
  const lift = scope.solve("admit lift", { type: "pickUpLift", action: "request" });
  const action = scope.solve("take bottle", { type: "pickUp", lift });
  const definition: IAutoMovieMotionDefinition = scope.define(action, action);
  const context: IAutoMovieMotionPickUpBinding["context"] = {
    ...await motionCompilerEntry(), params: { prop: "bottle", handle: "grip", lift: -1, hand: "left" },
  };
  let reads: number = 0;
  const request: IAutoMovieMotionPickUpBinding = {
    type: "pickUp", name: "pick",
    get context(): typeof context { ++reads; return context; },
    get interrupts(): never { throw new Error("The refused lift has no cut policy."); },
  };
  for (const demanded of [false, true]) {
    const plan: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [{
      name: "entry", parameters: [{ type: "pickUp", name: "pick" }],
      commands: [{ type: "call", source: "take", definition,
        bindings: [{ type: "input", source: "pick", target: "request" }] }],
      outputs: demanded ? [0] : [],
    }] });
    assert.ok(plan.success);
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = plan.value.bind([request]);
    assert.ok(bound.success);
    assert.equal(reads, demanded ? 1 : 0);
    assert.equal(bound.value.length, demanded ? 2 : 0);
    for (const output of bound.value) {
      assert.ok(output.type === "human" && !output.value.success);
      assert.equal(output.value.errors[0]?.axis, "lift");
      assert.equal(output.value.value, null);
    }
  }
  const admission: ReturnType<typeof compileMotionProgram> = compileMotionProgram({ roots: [scope.define(lift)] });
  assert.ok(admission.success);
  const accepted: ReturnType<IAutoMovieMotionPlan["bind"]> = admission.value.bind([{
    type: "pickUp", name: "request",
    context: {
      ...context, params: { ...context.params, lift: 0.25 },
      prop: (): never => { throw new Error("Lift admission cannot observe grip geometry."); },
    },
  }]);
  assert.ok(accepted.success && accepted.value[0]?.type === "pickUpLift" && accepted.value[0].value.success);
  assert.deepEqual(accepted.value[0].value.value, { side: "left", height: 0.25, defaults: [] });
  for (const held of [false, true, false]) {
    const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = admission.value.bind([{
      type: "pickUp", name: "request",
      context: {
        ...context,
        params: { prop: "bottle", handle: "grip", hand: "left" },
        entry: { ...context.entry, holds: held ? { right: "bottle" } : {} },
      },
    }]);
    assert.ok(bound.success && bound.value[0]?.type === "pickUpLift" && bound.value[0].value.success);
    assert.equal(bound.value[0].value.value.height, held ? 0 : 0.1);
    assert.equal(bound.value[0].value.value.defaults.length, held ? 0 : 1);
  }
});
