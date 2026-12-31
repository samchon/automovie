import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "./index";
import { box } from "./internal/test/box";

function isTrialStop(error: unknown, reason: string): boolean {
  return error instanceof Error && error.name === "TrialExhausted" &&
    error.message.includes(`The compiler trial stopped at ${reason}.`);
}

test("a bounded edit refuses its binary copy before applying the declaration", () => {
  const declared = { ...box(), extra: Uint8Array.of(1, 2, 3, 4) };
  const trial = AutoMovieCompiler.createJobTrial({ traversed: 0 }, "bounded");
  let active: IAutoMovieCompilerJobRequest.ITrial | undefined;
  using compiler = new AutoMovieCompiler({ trial: () => active });
  using control = new AutoMovieCompiler();
  const empty = control.model.product("box", { type: "restExtent" });
  active = trial;
  assert.throws(() => compiler.add(declared), (error: unknown) => isTrialStop(error, "traversed"));
  assert.equal(trial.usage().exceeded, "traversed");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  active = undefined;
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), empty);

  const observed = AutoMovieCompiler.createJobTrial({ traversed: 0 });
  using measured = new AutoMovieCompiler({ trial: () => observed });
  assert.ok(measured.add(declared).success);
  assert.ok(control.add(declared).success);
  assert.deepEqual(
    measured.model.product("box", { type: "restExtent" }),
    control.model.product("box", { type: "restExtent" }),
  );
  assert.equal(observed.usage().exceeded, "traversed");
  assert.deepEqual([observed.usage().live, observed.usage().reserved], [0, 0]);
});

test("a bounded direct request stops before accepting the answer and preserves the control", () => {
  let active: IAutoMovieCompilerJobRequest.ITrial | undefined;
  using compiler = new AutoMovieCompiler({ trial: () => active });
  using control = new AutoMovieCompiler();
  assert.ok(compiler.add(box()).success);
  assert.ok(control.add(box()).success);
  const expected = control.model.product("box", { type: "restExtent" });
  assert.ok(expected.success);
  const trial = AutoMovieCompiler.createJobTrial({ operations: 0 }, "bounded");
  active = trial;
  assert.throws(() => compiler.model.product("box", { type: "restExtent" }),
    (error: unknown) => isTrialStop(error, "operations"));
  assert.equal(trial.usage().exceeded, "operations");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  active = undefined;
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), expected);
});
