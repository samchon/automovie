import type { IAutoMovieCompilerMotion, IAutoMovieCompilerSelection } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { displayTime } from "../edit-clock/displayTime";
import { resolveBound } from "./resolveBound";

test("resolves each occurrence through the motion owner and preserves refusal alternatives", (): void => {
  const selection: IAutoMovieCompilerSelection<"performance"> = { target: "performance", id: "walk" };
  const cue = { type: "instant", performer: "p", anchor: "steps", name: "plant",
    calls: ["walk"], iterations: [2, "last"], offset: 0.25 } as const;
  const errors: IAutoMovieCompilerMotion.IFinding[] = [];
  let second: number | null = 1;
  const query: Pick<IAutoMovieCompilerMotion["query"], "instant"> = {
    instant(source, bound) {
      assert.equal(source, selection);
      assert.deepEqual(bound, cue);
      return second !== null ? { success: true, value: second } : { success: false, value: null, errors: [{
        domain: "compiler", producer: "motion.instant", kind: "reference", severity: "error",
        segments: [], iterations: [2], sources: [], path: "", value: "plant", expected: "A unique name",
        reason: "Missing instant", fix: "Select a declared instant",
        feasible: { kind: "alternatives", values: ["contact", "release"] },
      }] };
    },
  };
  function read(): ReturnType<typeof resolveBound> {
    return resolveBound(query, selection, cue, (found): void => { errors.push(...found); });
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
