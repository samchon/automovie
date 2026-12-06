import type { IAutoMovieConstructionParallelAxis } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { copy } from "./copy";

const outline = (value: number) => ({
  knots: [
    { site: "a", station: 0, value },
    { site: "b", station: 1, value },
  ],
});
const declaration = (): IAutoMovieConstructionParallelAxis => ({
  type: "parallel",
  origin: { x: outline(1), y: outline(2), z: outline(3) },
  u: { x: 1, y: 0, z: 0 },
  v: { x: 0, y: 0, z: 1 },
});

void test("copies the declaration in its own metres", (): void => {
  const source: IAutoMovieConstructionParallelAxis = declaration();
  const result: IAutoMovieConstructionParallelAxis = copy(source);
  assert.deepEqual(result, source);
});

void test("shares no knot list or direction record with the source", (): void => {
  const source: IAutoMovieConstructionParallelAxis = declaration();
  const result: IAutoMovieConstructionParallelAxis = copy(source);
  assert.notEqual(result.origin.x.knots, source.origin.x.knots);
  assert.notEqual(result.u, source.u);
  assert.notEqual(result.v, source.v);
});
