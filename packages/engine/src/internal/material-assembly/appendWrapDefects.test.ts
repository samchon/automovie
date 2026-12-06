import type { IAutoMovieMaterialLayer } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendWrapDefects } from "./appendWrapDefects";

function layer(id: string, thickness: number, finish: boolean = false, wrapsOpening: boolean = false, role: string = id): IAutoMovieMaterialLayer {
  return { id, role, substance: "solid", thickness, material: null, finish, wrapsOpening };
}

function defects(layers: IAutoMovieMaterialLayer[]): string[] {
  const collector = new AutoMovieEngineViolationCollector();
  appendWrapDefects(layers, collector, "$input");
  return collector.items.map((v) => v.path);
}

void test("accepts wrapping runs that start at either face", (): void => {
  assert.deepEqual(defects([layer("a", 1, true, true), layer("b", 1), layer("c", 1, true, true)]), []);
  assert.deepEqual(defects([layer("a", 1, true, true), layer("b", 1, false, true)]), []);
});

void test("refuses a wrap buried behind a layer that stops at the jamb", (): void => {
  assert.deepEqual(defects([layer("a", 1), layer("b", 1, false, true), layer("c", 1)]), ["$input.layers[1].wrapsOpening"]);
});
