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

import { AutoMovieFilmCamera } from "../../services/AutoMovieFilmCamera";
import type { ISinglePlacement } from "../camera/ISinglePlacement";
import { recordFilmWork } from "../test/recordFilmWork";
import { filmQueries } from "./filmQueries";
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
    service<Input, Output>(name: string, fn: (input: Input) => Output, input: Input): Output {
      calls.push(name);
      return fn(input);
    },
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

test("the camera query charges the active fit without reading an entry or changing its key", (): void => {
  const keys: unknown[] = [];
  const registry: IAutoMovieCompilerRegistry = {
    register: (definition) => (context, key) => {
      keys.push(key);
      return definition.execute(context, key);
    },
  };
  const { placement } = filmQueries(registry, AutoMovieFilmCamera);
  const plain: IAutoMovieCompilerQueryContext = {
    digest: () => assert.fail(),
    size: () => assert.fail(),
    index: () => assert.fail(),
    member: () => assert.fail(),
    service: (_name, fn, input) => fn(input),
  };
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const input: ISinglePlacement = {
    type: "single",
    gate: { rotation, inverse: rotation, upper: 0.5, lower: -0.5, centre: 0 },
    projection: { left: -1, right: 1, top: 1, bottom: -1, near: 1, far: 10 },
    points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }],
  };
  let trial = recordFilmWork();
  const active: IAutoMovieCompilerQueryContext = {
    ...plain, work: () => trial.observer,
    get request(): never { return assert.fail("An entry read changes the query dependencies."); },
  };
  const control = placement(plain, input);
  assert.deepEqual(control.value?.position, { x: 0, y: 1, z: 2 });
  assert.deepEqual(placement(active, input), control);
  assert.deepEqual(keys, [{ input }, { input }]);
  // One non-origin rotation, two depth checks, no horizontal search.
  assert.deepEqual(trial.counts, {
    attempts: 1, operations: 3, traversed: 80, peak: 64, live: 0,
    dependencies: 0, renewals: 0, boundaries: 0,
  });
  const first = trial;
  trial = recordFilmWork();
  const clipped: ISinglePlacement = { ...input, projection: { ...input.projection, near: 3 } };
  assert.deepEqual(placement(active, clipped), placement(plain, clipped));
  assert.equal(placement(plain, clipped).value, null);
  assert.equal(trial.counts.operations, 2);
  assert.equal(trial.counts.traversed, 24);
  assert.equal(trial.counts.peak, 64);
  assert.equal(trial.counts.live, 0);
  assert.equal(first.counts.attempts, 1);

  const broken: ISinglePlacement = {
    ...input, points: [input.points[0]!, {
      get x(): never { throw new Error("unavailable point"); }, y: 1, z: 0,
    }],
  };
  const failed = placement(active, broken);
  assert.deepEqual(failed, placement(plain, broken));
  assert.ok(!failed.success);
  assert.deepEqual(failed.errors.map(({ producer, reason }) => [producer, reason]), [
    ["film.frame", "unavailable point"],
  ]);
  assert.equal(trial.counts.attempts, 2);
  assert.equal(trial.counts.live, 0);
});
