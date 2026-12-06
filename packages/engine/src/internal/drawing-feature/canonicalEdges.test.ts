import type { IAutoMovieDrawingTriangle, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWeldedEdge } from "./IWeldedEdge";
import { canonicalEdges } from "./canonicalEdges";

const v = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const keys = (edges: readonly IWeldedEdge[]): string[] => edges.map((edge: IWeldedEdge): string => `${edge.from.key}|${edge.to.key}`);

void test("welds the shared edge of two triangles once, each edge ordered and sorted on the grid", (): void => {
  const triangles: IAutoMovieDrawingTriangle[] = [
    { a: v(0, 0, 0), b: v(1, 0, 0), c: v(0, 1, 0) },
    { a: v(1, 0, 0), b: v(1, 1, 0), c: v(0, 1, 0) },
  ];
  assert.deepEqual(keys(canonicalEdges(triangles)), ["0,0,0|0,1,0", "0,0,0|1,0,0", "0,1,0|1,0,0", "0,1,0|1,1,0", "1,0,0|1,1,0"]);
});

void test("drops the zero-length edges of a degenerate triangle", (): void => {
  assert.deepEqual(keys(canonicalEdges([{ a: v(0, 0, 0), b: v(0, 0, 0), c: v(2, 0, 0) }])), ["0,0,0|2,0,0"]);
});
