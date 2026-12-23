import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { registerFilm } from "./registerFilm";

test("registerFilm turns a throwing service into a typed finding and supports active query contexts", (): void => {
  const calls: string[] = [];
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      return (context, key) => definition.execute(context, key);
    },
  };
  const context: IAutoMovieCompilerQueryContext = {
    digest: (): string => "sha256:0",
    size: (): number => 0,
    member: (): undefined => undefined,
    index: (): readonly never[] => [],
    untracked: (): void => {},
    service<Input, Output>(name: string, fn: (input: Input) => Output, input: Input): Output {
      calls.push(name);
      return fn(input);
    },
    intern: <T extends object>(_key: string, value: T): T => value,
  };
  const request: IAutoMovieCompilerRequest = {
    model: {} as IAutoMovieCompilerModel,
    environment: {} as IAutoMovieCompilerEnvironment,
    motion: {} as IAutoMovieCompilerMotion,
    staging: {} as IAutoMovieCompilerRequest["staging"],
    with: (): IAutoMovieCompilerRequest => request,
    run: (_site, evaluate) => evaluate(context) as never,
  };
  const failing = registerFilm<number, number>(registry, "film.fail", (x: number): number => {
    if (x < 0) throw new Error("negative input");
    return x * 2;
  });

  const ok = failing(context, 3);
  assert.equal(ok.success, true);
  assert.equal(ok.value, 6);

  const bad = failing(request, -1);
  assert.equal(bad.success, false);
  assert.equal(bad.errors[0]?.domain, "compiler");
  assert.equal(bad.errors[0]?.kind, "service");
  assert.equal(bad.errors[0]?.producer, "film.fail");
  assert.match(bad.errors[0]?.reason ?? "", /negative input/u);
  assert.deepEqual(calls, ["film.fail", "film.fail"]);
});
