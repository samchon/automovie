import type { IAutoMovieBoundaryWallCut, IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { canonicalRectangularBuilding } from "../../../../../tooling/test-runner/src/support/engine/canonicalRectangularBuilding";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { boundaryWallCut } from "./boundaryWallCut";

void test("cuts a wall to its face rectangle and the openings it carries", (): void => {
  const cut: IAutoMovieBoundaryWallCut = boundaryWallCut(canonicalRectangularBuilding(), "wall-south");
  assert.equal(cut.width, 4);
  assert.equal(cut.height, 3);
  assert.equal(cut.depth, 0.2);
  assert.ok(vclose(cut.origin, { x: 2, y: 1.5, z: 0 }));
  assert.deepEqual(cut.openings, [{ id: "door-main", x: 1.5, y: 0, width: 1, height: 2.1 }]);
  assert.deepEqual(boundaryWallCut(canonicalRectangularBuilding(), "wall-north").openings, []);
});

void test("refuses an unknown boundary and one without a face", (): void => {
  const record: IAutoMovieBuiltEnvironment = canonicalRectangularBuilding();
  assert.throws(() => boundaryWallCut(record, "wall-up"), /built environment "hall-house" has no boundary "wall-up"/);
  const faceless: IAutoMovieBuiltEnvironment = {
    ...record,
    boundaries: record.boundaries.map((boundary) => (boundary.id === "wall-east" ? { ...boundary, face: undefined } : boundary)),
  };
  assert.throws(() => boundaryWallCut(faceless, "wall-east"), /boundary "wall-east" of built environment "hall-house" declares no face to cut/);
});
