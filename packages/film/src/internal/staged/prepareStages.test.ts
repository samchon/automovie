import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { postMotion } from "../test/staged/postMotion";
import type { IStages } from "./IStages";
import { prepareStages } from "./prepareStages";

test("a motion and an environment are prepared once for all shots that share them", (): void => {
  const compiled: string[] = [];
  const displayed: string[] = [];
  const envOne = { id: "one" };
  const envTwo = { id: "two" };
  const stages: IStages = prepareStages({
    environment: {
      compile: (selection: IAutoMovieCompilerSelection<"environment">) => {
        compiled.push(selection.id);
        const value = selection.scope?.[0]?.id === "one" ? envOne : envTwo;
        return { success: true, value, errors: [] };
      },
      display: (environment: { readonly id: string }) => {
        displayed.push(environment.id);
        return { success: true, value: [], errors: [] };
      },
    },
  } as unknown as IAutoMovieCompilerRequest);
  const origin = { x: 0, y: 0, z: 0 };
  const motion: IAutoMovieStagedMotion = postMotion(origin, origin);
  const known: IStages.IMotion = stages.motion(motion);
  assert.equal(stages.motion(motion), known);
  assert.notEqual(stages.motion(postMotion(origin, origin)), known);

  // Each shot selects its environment with an object of its own.
  function court(act: string): IAutoMovieCompilerSelection<"environment"> {
    return { target: "environment", id: "court", scope: [{ type: "sequence", id: act }] };
  }
  const first: ReturnType<IStages["environment"]> = stages.environment(court("one"));
  assert.equal(stages.environment(court("one")), first);
  assert.deepEqual(compiled, ["court"]);
  // Display projection is shared across N plays of the same compiled environment.
  for (const count of [8, 16]) {
    const firstDisplay = stages.display(first.value!);
    for (let i: number = 0; i < count; ++i)
      assert.equal(stages.display(first.value!), firstDisplay);
  }
  assert.deepEqual(displayed, ["one"]);
  // Positive control: a second compiled environment projects once of its own.
  const second: ReturnType<IStages["environment"]> = stages.environment(court("two"));
  assert.deepEqual(compiled, ["court", "court"]);
  stages.display(second.value!);
  stages.display(second.value!);
  assert.deepEqual(displayed, ["one", "two"]);
});
