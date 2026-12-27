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
  const stages: IStages = prepareStages({
    environment: { compile: (selection: IAutoMovieCompilerSelection<"environment">) => {
      compiled.push(selection.id);
      return { success: false, value: null, errors: [] };
    } },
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
  // The same name in another part of the film is another environment.
  stages.environment(court("two"));
  assert.deepEqual(compiled, ["court", "court"]);
});
