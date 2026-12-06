import type { IAutoMovieMaterialAssembly, IAutoMovieMaterialLayer } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendFinishDefects } from "./appendFinishDefects";

function layer(id: string, thickness: number, finish: boolean = false, wrapsOpening: boolean = false, role: string = id): IAutoMovieMaterialLayer {
  return { id, role, substance: "solid", thickness, material: null, finish, wrapsOpening };
}

function defects(layers: IAutoMovieMaterialLayer[], first: "exposed" | "concealed", last: "exposed" | "concealed"): string[] {
  const collector = new AutoMovieEngineViolationCollector();
  appendFinishDefects({ layers, faces: { first, last } } as IAutoMovieMaterialAssembly, collector, "$input");
  return collector.items.map((v) => v.expected);
}

void test("accepts finishes exactly on the exposed faces", (): void => {
  assert.deepEqual(defects([layer("paint", 0.001, true), layer("core", 0.1), layer("render", 0.01, true)], "exposed", "exposed"), []);
  assert.deepEqual(defects([layer("core", 0.1)], "concealed", "concealed"), []);
});

void test("names a doubled finish apart from a buried one", (): void => {
  assert.deepEqual(defects([layer("a", 1, true), layer("b", 1, true), layer("c", 1, true)], "exposed", "exposed"), [
    'material layer "b" lays a finish over the finish beside it',
  ]);
  assert.deepEqual(defects([layer("a", 1, true), layer("b", 1), layer("c", 1, true), layer("d", 1), layer("e", 1, true)], "exposed", "exposed"), [
    'material layer "c" is a finish buried between layers and reaches no exposed face',
  ]);
});

void test("refuses a bare exposed face and a finish spent on a concealed one", (): void => {
  assert.deepEqual(defects([layer("a", 1), layer("b", 1, true)], "exposed", "concealed"), [
    'no finish presents the exposed first face; material layer "a" is the layer that reaches it',
    'material layer "b" spends a finish on the concealed last face',
  ]);
});

void test("answers both faces of a single-layer stack at once", (): void => {
  assert.deepEqual(defects([layer("slab", 0.2)], "exposed", "exposed"), [
    'no finish presents the exposed first and last face; material layer "slab" is the layer that reaches it',
  ]);
  assert.deepEqual(defects([], "exposed", "exposed"), []);
});
