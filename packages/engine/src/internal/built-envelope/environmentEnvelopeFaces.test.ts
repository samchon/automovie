import type { IAutoMovieBuiltEnvelopeFace, IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { canonicalRectangularBuilding } from "../../../../../tooling/test-runner/src/support/engine/canonicalRectangularBuilding";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentEnvelopeFaces } from "./environmentEnvelopeFaces";

void test("classifies each single-space face by its outward normal, in boundary order", (): void => {
  const faces: IAutoMovieBuiltEnvelopeFace[] = environmentEnvelopeFaces(canonicalRectangularBuilding());
  assert.deepEqual(
    faces.map(({ boundary, aspect, building, space }): string[] => [boundary, aspect, building, space]),
    [
      ["floor-slab", "underside", "house", "hall"],
      ["roof-top", "roof", "house", "hall"],
      ["wall-east", "facade", "house", "hall"],
      ["wall-north", "facade", "house", "hall"],
      ["wall-south", "facade", "house", "hall"],
      ["wall-west", "facade", "house", "hall"],
    ],
  );
  const east: IAutoMovieBuiltEnvelopeFace = faces[2]!;
  assert.ok(vclose(east.centroid, { x: 4, y: 1.5, z: 3 }));
  assert.ok(vclose(east.normal, { x: 1, y: 0, z: 0 }));
  assert.ok(vclose(east.vertices[0]!, { x: 4, y: 0, z: 6 }));
  assert.equal(east.thickness, 0.2);
});

void test("skips a shared, faceless or unresolved boundary", (): void => {
  const record: IAutoMovieBuiltEnvironment = canonicalRectangularBuilding();
  const [first, second, third] = record.boundaries;
  const edited: IAutoMovieBuiltEnvironment = {
    ...record,
    boundaries: [
      { ...first!, spaces: ["hall", "yard"] },
      { ...second!, face: undefined },
      { ...third!, spaces: ["ghost"] },
      ...record.boundaries.slice(3),
    ],
  };
  assert.deepEqual(
    environmentEnvelopeFaces(edited).map(({ boundary }): string => boundary),
    ["floor-slab", "roof-top", "wall-west"],
  );
});
