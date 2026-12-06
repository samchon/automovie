import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IBuiltRouteFloorEdge } from "./IBuiltRouteFloorEdge";
import { edgeBefore } from "./edgeBefore";

function edge(fromX: number, fromZ: number, toX: number, toZ: number): IBuiltRouteFloorEdge {
  return {
    from: { x: fromX, y: 0, z: fromZ },
    to: { x: toX, y: 0, z: toZ },
    closest: (point: IAutoMovieVector3): IAutoMovieVector3 => point,
  };
}

void test("orders edges by start x, start z, end x, then end z", (): void => {
  assert.equal(edgeBefore(edge(0, 9, 9, 9), edge(1, 0, 0, 0)), true);
  assert.equal(edgeBefore(edge(1, 0, 9, 9), edge(1, 1, 0, 0)), true);
  assert.equal(edgeBefore(edge(1, 1, 0, 5), edge(1, 1, 1, 0)), true);
  assert.equal(edgeBefore(edge(1, 1, 1, 0), edge(1, 1, 1, 1)), true);
  assert.equal(edgeBefore(edge(1, 1, 1, 1), edge(1, 1, 1, 1)), false);
  assert.equal(edgeBefore(edge(2, 0, 0, 0), edge(1, 9, 9, 9)), false);
});
