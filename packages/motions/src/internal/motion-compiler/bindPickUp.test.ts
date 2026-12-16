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

test("the pickup reads only each reached request field, with or without a trace", async () => {
  const scope = AutoMovieMotionFactory.scope("pickup", { action: "pickUp" });
  const lift = scope.solve("height", { type: "pickUpLift", action: "action" });
  const whole = scope.solve("grip", { type: "pickUp", lift });
  const base = await motionCompilerEntry();
  for (const traced of [false, true]) {
    for (const mode of ["unused", "steady", "occupied", "default", "refused", "missing"]) {
      const reads: string[] = [];
      const fields: string[] = [];
      const roots = mode === "unused" ? [scope.define()]
        : [mode === "refused" || mode === "missing" ? scope.define(whole) : scope.define(lift)];
      const compiled = compileMotionProgram({ roots }, !traced ? undefined : (event) => {
        if (event.type !== "retained" || event.resources === undefined) return;
        const { resources, reads: witnesses } = event.resources;
        for (const [i, access] of resources.reads.entries())
          if ("field" in access && access.field !== undefined && witnesses[i] != null)
            fields.push(access.field);
      });
      assert.ok(compiled.success);
      const binding: IAutoMovieMotionPickUpBinding = {
        type: "pickUp", name: "action",
        get context() {
          reads.push("context");
          return {
            ...base,
            entry: { ...base.entry, holds: mode === "steady" ? { right: "camera" } : mode === "occupied" ? { left: "bag" } : {} },
            get params() {
              reads.push("params");
              return {
                get hand(): "left" { reads.push("hand"); return "left"; },
                get lift() { reads.push("lift"); return mode === "refused" ? -1 : undefined; },
                get prop() { reads.push("prop"); return "camera"; },
                get use() { reads.push("use"); return undefined; },
                get along(): never { return assert.fail("no selected handle"); },
                get handle() { reads.push("handle"); return "missing"; },
              };
            },
          };
        },
        get interrupts(): never { return assert.fail("no accepted grip"); },
      };
      const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = compiled.value.bind([binding]);
      assert.ok(bound.success);
      const expected = mode === "unused" ? [] : ["context", "params", "hand", "lift", "prop"];
      if (mode === "missing") expected.push("use");
      assert.deepEqual(reads, expected, mode);
      if (traced) {
        assert.equal(fields.includes("defaults"), mode === "default" || mode === "missing");
        assert.equal(fields.includes("dominance"), false);
        assert.equal(fields.includes("offset"), mode === "occupied");
        assert.equal(fields.includes("holds"), mode !== "unused");
        assert.equal(fields.includes("interrupts"), false);
        assert.equal(fields.includes("scene"), mode === "missing");
      }
    }
  }
});
