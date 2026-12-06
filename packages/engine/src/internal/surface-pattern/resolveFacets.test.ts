import type { IAutoMoviePatternFacet, IAutoMovieSurfacePatternResult } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { resolveFacets } from "./resolveFacets";

const RESULT = {
  id: "floor",
  quantities: { zones: [{ zone: "hall" }, { zone: "porch" }] },
} as IAutoMovieSurfacePatternResult;

function facet(zone: string): IAutoMoviePatternFacet {
  return {
    zone, anchor: { u: 0, v: 0 },
    frame: { origin: { x: 0, y: 0, z: 0 }, u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 0, z: -1 } },
  };
}

void test("indexes each declared zone's panel by zone id", (): void => {
  const panels = resolveFacets(RESULT, [facet("porch")]);
  assert.deepEqual([...panels.keys()], ["porch"]);
  const normal = panels.get("porch")!.normal;
  assert.deepEqual([Math.abs(normal.x), normal.y, Math.abs(normal.z)], [0, 1, 0]);
});

void test("refuses an unlaid zone and a repeated zone", (): void => {
  assert.throws(() => resolveFacets(RESULT, [facet("attic")]), /zone "attic", which pattern "floor" did not lay/);
  assert.throws(() => resolveFacets(RESULT, [facet("hall"), facet("hall")]), /zone "hall" must be unique/);
});
