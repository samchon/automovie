import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IWelded } from "./IWelded";
import { canonicalVertices } from "./canonicalVertices";

void test("welds shared corners once and orders the welded vertices", (): void => {
  const p = (x: number, y: number) => ({ x, y, z: 0 });
  const vertices: IWelded[] = canonicalVertices([
    { a: p(1, 1), b: p(0, 0), c: p(1, 0) },
    { a: p(1, 0.0000001), b: p(0, 1), c: p(0, 0) },
  ]);
  assert.deepEqual(
    vertices.map((vertex: IWelded): string => vertex.key),
    ["0,0,0", "0,1,0", "1,0,0", "1,1,0"],
  );
});
