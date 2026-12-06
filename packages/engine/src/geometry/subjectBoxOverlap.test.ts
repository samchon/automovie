import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieSubjectBox } from "@automovie/interface";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("subject box overlap distinguishes touching and separated prepared subject bounds", (): void => {
  function box(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
  ): IAutoMovieSubjectBox {
    return {
      min: { x: minX, y: minY, z: minZ },
      max: { x: maxX, y: maxY, z: maxZ },
    };
  }

  const unit: IAutoMovieSubjectBox = box(0, 0, 0, 1, 1, 1);
  const touching: IAutoMovieSubjectBox[] = [
    box(1, 0, 0, 2, 1, 1),
    box(1, 1, 0, 2, 2, 1),
    box(1, 1, 1, 2, 2, 2),
  ];
  assert(
    touching.every(
      (other: IAutoMovieSubjectBox): boolean =>
        AutoMovieEngineGeometry.subjectBoxesOverlap(unit, other) &&
        AutoMovieEngineGeometry.subjectBoxesOverlap(other, unit),
    ),
    "touching faces, edges and corners overlap",
  );
  const inner: IAutoMovieSubjectBox = box(0.25, 0.25, 0.25, 0.75, 0.75, 0.75);
  assert(
    AutoMovieEngineGeometry.subjectBoxesOverlap(unit, inner) &&
      AutoMovieEngineGeometry.subjectBoxesOverlap(inner, unit),
    "a nested box overlaps in either order",
  );
  const next: number = 1 + Number.EPSILON;
  const apart: IAutoMovieSubjectBox[] = [
    box(next, 0, 0, 2, 1, 1),
    box(0, next, 0, 1, 2, 1),
    box(0, 0, next, 1, 1, 2),
  ];
  assert(
    apart.every(
      (other: IAutoMovieSubjectBox): boolean =>
        !AutoMovieEngineGeometry.subjectBoxesOverlap(unit, other) &&
        !AutoMovieEngineGeometry.subjectBoxesOverlap(other, unit),
    ),
    "one step past a face separates the boxes",
  );
});
