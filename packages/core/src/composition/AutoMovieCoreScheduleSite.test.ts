import type { IAutoMovieComposition, IAutoMovieIntent, IAutoMovieScheduleLaws, IAutoMovieScheduleSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreComposition } from "./AutoMovieCoreComposition";
import { AutoMovieCoreSchedule } from "./AutoMovieCoreSchedule";

test("a demanded timing site uses authored slots, even for a repeated intent", (): void => {
  const shared: IAutoMovieIntent = { subject: "a", capability: "move" };
  const group: IAutoMovieComposition = AutoMovieCoreComposition.parallel(
    AutoMovieCoreComposition.sequence(shared, shared),
    { subject: "b", capability: "wait" },
  );
  const order: (number | string)[] = [];
  const contexts: string[][] = [];
  const laws: IAutoMovieScheduleLaws = {
    timing(intent, context) {
      assert.equal(arguments.length, 2);
      assert.equal(this, laws);
      contexts.push(Object.keys(context));
      order.push(intent.subject);
      if (intent === shared && context.start === 0) context.demand?.("b");
      return { success: true, value: { duration: 1 } };
    },
  };
  const direct: AutoMovieCoreSchedule.PlacementResult = AutoMovieCoreSchedule.resolveResult(group, laws);
  assert.ok(direct.success);
  const shape: string[][] = contexts.splice(0);
  order.length = 0;
  const stack: IAutoMovieScheduleSite[] = [];
  const traced: AutoMovieCoreSchedule.PlacementResult = AutoMovieCoreSchedule.resolveResult(group, laws, (axis, site, phase): void => {
    if (phase === "enter") {
      stack.push(site);
      if (axis === "timing") order.push(site.slot);
    } else assert.equal(stack.pop(), site);
  });
  assert.equal(stack.length, 0);
  assert.deepEqual(traced, direct);
  assert.deepEqual(contexts, shape);
  assert.deepEqual(order, [0, "a", 2, "b", 1, "a"]);
});

test("throwing observers cannot skip a law or reject its committed result", (): void => {
  const reason: Error = new Error("stopped");
  let calls: number = 0;
  const result: AutoMovieCoreSchedule.PlacementResult = AutoMovieCoreSchedule.resolveResult(
    AutoMovieCoreComposition.sequence({ subject: "a", capability: "walk" }),
    { timing: () => {
      ++calls;
      return { success: true, value: { duration: 1 } };
    } },
    () => { throw reason; },
  );
  assert.equal(calls, 1);
  assert.ok(result.success);
  assert.equal(result.value.end, 1);
});

test("ignored nested demand failures unwind every caller even when observation throws", (): void => {
  const group: IAutoMovieComposition = AutoMovieCoreComposition.parallel(
    { subject: "a", capability: "move" },
    { subject: "b", capability: "move" },
    { subject: "c", capability: "move" },
  );
  const primary: Error = new Error("unavailable");
  const laws: IAutoMovieScheduleLaws = {
    timing(intent, context) {
      if (intent.subject === "c") throw primary;
      context.demand?.(intent.subject === "a" ? "b" : "c");
      return { success: true, value: { duration: 1 } };
    },
  };
  const direct: AutoMovieCoreSchedule.PlacementResult = AutoMovieCoreSchedule.resolveResult(group, laws);
  const events: string[] = [];
  const result: AutoMovieCoreSchedule.PlacementResult = AutoMovieCoreSchedule.resolveResult(group, laws, (axis, site, phase) => {
    if (axis === "timing") events.push(site.slot + "/" + phase);
    throw new Error("observer");
  });
  assert.deepEqual(result, direct);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.value, primary);
  assert.deepEqual(events, ["0/enter", "1/enter", "2/enter", "2/throw", "1/failure", "0/failure"]);
});

test("an exit observer cannot replace the original timing exception or report itself", (): void => {
  const primary: Error = new Error("timing");
  const phases: string[] = [];
  const sites: IAutoMovieScheduleSite[] = [];
  const result: AutoMovieCoreSchedule.PlacementResult = AutoMovieCoreSchedule.resolveResult(
    AutoMovieCoreComposition.sequence({ subject: "a", capability: "walk" }),
    { timing: () => { throw primary; } },
    (axis, site, phase) => {
      sites.push(site);
      phases.push(axis + "/" + phase);
      if (phase === "throw") throw new Error("observer");
    },
  );
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.value, primary);
  assert.deepEqual(phases, ["timing/enter", "timing/throw"]);
  assert.equal(sites[0], sites[1]);
});
