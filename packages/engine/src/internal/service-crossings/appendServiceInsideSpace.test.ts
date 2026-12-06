import type { IAutoMovieBuiltEnvironment, IAutoMovieVector3 } from "@automovie/interface";

import { serviceEnvironment } from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceEnvironment";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { appendServiceInsideSpace } from "./appendServiceInsideSpace";

const defects = (space: string, point: IAutoMovieVector3): string[][] => {
  const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  appendServiceInsideSpace({
    environment,
    spaceIds: new Set(environment.spaces.map((entry): string => entry.id)),
    space,
    point,
    path: "p",
    subject: 'service node "n"',
    out,
  });
  return out.items.map(({ kind, path, expected }): string[] => [kind, path, expected]);
};

void test("admits a point inside its space's volume", (): void => {
  assert.deepEqual(defects("plant", { x: 8, y: 1, z: 1 }), []);
});

void test("refuses a point outside its space's volume", (): void => {
  assert.deepEqual(defects("plant", { x: 1, y: 1, z: 1 }), [["type", "p", 'service node "n" stands outside logical space "plant"']]);
});

void test("leaves an undeclared space to its own reference check", (): void => {
  assert.deepEqual(defects("ghost", { x: 1, y: 1, z: 1 }), []);
});
