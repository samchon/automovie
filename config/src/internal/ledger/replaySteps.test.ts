import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnitStep } from "./IUnitStep";
import { lastStepIn } from "./lastStepIn.ts";
import { readUnitOutcome } from "./readUnitOutcome.ts";
import { replaySteps } from "./replaySteps.ts";

type Task = Parameters<typeof replaySteps.finish>[0];

const FILE = "suite.test.ts";

function recover(steps: IUnitStep[], stops: IUnitStep[]) {
  const bytes = Buffer.from(steps.map((step) => JSON.stringify(step) + "\n").join(""));
  return replaySteps(FILE, stops, lastStepIn.all(FILE, [bytes]));
}

function completed(id: string, fail: boolean): Task {
  const errors = [{ name: "AssertionError", message: id, stack: id + " at the first try" }];
  return {
    id,
    mode: "run",
    meta: { __vitest_label__: "original " + id },
    result: {
      state: fail ? "fail" : "pass",
      duration: 13,
      errors: fail ? errors : undefined,
      attempts: [
        { state: "fail", errors, startTime: 1, duration: 9, retryIndex: 0, repeatIndex: 0 },
        {
          state: fail ? "fail" : "pass",
          errors: fail ? errors : undefined,
          startTime: 10,
          duration: 4,
          retryIndex: 1,
          repeatIndex: 0,
        },
      ],
    },
  };
}

test("two interrupted tests preserve completed attempts without running their bodies again", () => {
  const steps: IUnitStep[] = [];
  const stops: IUnitStep[] = [];
  const bodies: string[] = [];
  const restored: string[][] = [];
  const names = ["pass", "fail", "skip", "stop A", "middle", "stop B", "after"];
  for (const stop of ["stop A", "stop B", undefined]) {
    const replay = recover(steps, stops);
    steps.push({ file: FILE, name: "loading", at: steps.length });
    const reused: string[] = [];
    restored.push(reused);
    for (const id of names) {
      const task: Task = { id, mode: id === "skip" ? "skip" : "run", meta: {} };
      const expected = completed(id, id === "fail" || id === "middle");
      if (replay(task, id)) {
        reused.push(id);
        assert.equal(task.mode, "skip");
        assert.deepEqual(task.result, expected.result);
        assert.deepEqual(task.meta, expected.meta);
        const outcome = readUnitOutcome(
          task.result?.state === "fail" ? "failed" : "passed",
          task.result?.errors,
          task.result?.duration,
          10,
        );
        assert.deepEqual(outcome, id === "pass"
          ? { state: "passed", ms: 13 }
          : { state: "failed", ms: 13, reason: id + " at the first try" });
        continue;
      }
      if (id === "skip") {
        assert.equal(task.mode, "skip");
        assert.equal(task.result, undefined);
        continue;
      }
      if (stops.some((step) => step.id === id)) {
        assert.equal(task.result, undefined);
        continue;
      }
      bodies.push(id);
      const step = { file: FILE, id, name: id, at: steps.length };
      steps.push(step);
      if (id === stop) {
        stops.push(step);
        break;
      }
      const finished = replaySteps.finish(expected, id);
      assert.ok(finished);
      steps.push({ file: FILE, id: "suite", name: "hooks", at: steps.length, finished });
    }
  }
  assert.deepEqual(bodies, ["pass", "fail", "stop A", "middle", "stop B", "after"]);
  assert.deepEqual(restored, [[], ["pass", "fail"], ["pass", "fail", "middle"]]);
  assert.deepEqual(stops.map((step) => step.id), ["stop A", "stop B"]);
});

test("only the matching interrupted attempt may supply a verdict", () => {
  const stop = { file: FILE, id: "stop", name: "stopped", at: 5 };
  const task = (): Task => ({ id: "done", mode: "queued", meta: {} });
  const finished = replaySteps.finish(completed("done", false), "same");
  const hooks = { file: FILE, id: "suite", name: "hooks", at: 4, finished };
  const loading = { file: FILE, name: "loading", at: 3 };
  const steps = [loading, hooks, stop, { ...stop, file: "other" }];
  assert.equal(recover(steps, [stop])(task(), "same"), true);
  assert.equal(recover([hooks, loading, stop], [stop])(task(), "same"), false);
  assert.equal(recover([loading, { ...hooks, file: "other" }, stop], [stop])(task(), "same"), false);
  assert.equal(recover(steps, [stop])(task(), "changed"), false);
  for (const change of [{ file: "other" }, { at: 6 }, { id: "other" }, { name: "changed" }])
    assert.equal(recover(steps, [{ ...stop, ...change }])(task(), "same"), false);
  const prior = completed("done", true);
  assert.equal(recover(steps, [stop])(prior, "same"), false);
  assert.deepEqual(prior, completed("done", true));
  assert.equal(recover(steps, [stop])({ ...task(), mode: "skip" }, "same"), false);
  assert.equal(replaySteps.finish({ ...task(), result: { state: "skip" } }, "same"), undefined);
});

test("an equal millisecond does not transfer a callback across workers or file attempts", () => {
  const identity = { file: FILE, at: 100, worker: 41, attempt: 2 };
  const stop = { ...identity, id: "stop", name: "stopped" };
  const hooks = { ...identity, id: "suite", name: "hooks", finished: replaySteps.finish(completed("done", true), "done") };
  const loading = { ...identity, name: "loading" };
  const task = (): Task => ({ id: "done", mode: "run", meta: {} });
  assert.equal(recover([loading, hooks, stop], [stop])(task(), "done"), true);
  for (const other of [{ worker: 42 }, { attempt: 1 }]) {
    assert.equal(recover([loading, hooks, stop], [{ ...stop, ...other }])(task(), "done"), false);
    assert.equal(recover([loading, { ...hooks, ...other }, stop], [stop])(task(), "done"), false);
  }
});
