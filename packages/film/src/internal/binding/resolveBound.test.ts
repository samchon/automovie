import type { IAutoMovieCompilerMotion, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { displayTime } from "../edit-clock/displayTime";
import { resolveBound } from "./resolveBound";

test("resolves each occurrence through the motion owner and preserves refusal alternatives", (): void => {
  const cue = { type: "instant", performer: "p", anchor: "steps", name: "plant",
    calls: ["walk"], iterations: [2, "last"], offset: 0.25 } as const;
  const errors: IAutoMovieCompilerMotion.IFinding[] = [];
  let second: number | null = 1;
  function declared(bound: Parameters<Parameters<typeof resolveBound>[1]>[0]):
    IAutoMovieResult<number, IAutoMovieCompilerMotion.IFinding, null> {
    assert.deepEqual(bound, cue);
    return second !== null ? { success: true, value: second } : { success: false, value: null, errors: [{
      domain: "compiler", producer: "motion.instant", kind: "reference", severity: "error",
      segments: [], iterations: [2], sources: [], path: "", value: "plant", expected: "A unique name",
      reason: "Missing instant", fix: "Select a declared instant",
      feasible: { kind: "alternatives", values: ["contact", "release"] },
    }] };
  }
  function read(): ReturnType<typeof resolveBound> {
    return resolveBound(cue, declared, (found): void => { errors.push(...found); });
  }
  assert.equal(displayTime(read()!), 1);
  second = 2;
  assert.equal(displayTime(read()!), 2);
  second = null;
  assert.equal(read(), null);
  const error = errors[0];
  assert.ok(error?.domain === "compiler");
  assert.deepEqual(error.feasible, { kind: "alternatives", values: ["contact", "release"] });
  assert.deepEqual(error.iterations, [2]);
});

test("a second and a frame are read from the clock alone", (): void => {
  function never(): never {
    throw new Error("The movement of the scene was asked.");
  }
  assert.equal(displayTime(resolveBound({ type: "second", seconds: 1.5 }, never, never)!), 1.5);
  // Frame 48 of 24 frames in a second begins at 48 / 24 = 2 s.
  assert.equal(displayTime(resolveBound(
    { type: "frame", frame: 48, rate: { numerator: 24, denominator: 1 } }, never, never)!), 2);
  assert.equal(resolveBound({ type: "second", seconds: -1 }, never, never), null);
});
