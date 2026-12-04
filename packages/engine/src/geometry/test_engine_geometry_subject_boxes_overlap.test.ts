import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieSubjectBox } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `subjectBoxesOverlap` is the closed-box predicate shared by Engine scene
 * collision and Render collision motion broad phases.
 *
 * Scenarios:
 *
 * 1. Unit boxes that share only a face, an edge or a corner overlap.
 * 2. A box nested inside another overlaps in either argument order.
 * 3. A gap of one binary64 step past the face separates the boxes on each axis.
 */
export function test_engine_geometry_subject_boxes_overlap(): void {
  const unit: IAutoMovieSubjectBox = box(0, 0, 0, 1, 1, 1);
  const touching: IAutoMovieSubjectBox[] = [
    box(1, 0, 0, 2, 1, 1),
    box(1, 1, 0, 2, 2, 1),
    box(1, 1, 1, 2, 2, 2),
  ];
  TestValidator.predicate(
    "touching faces, edges and corners overlap",
    touching.every(
      (other: IAutoMovieSubjectBox): boolean =>
        AutoMovieEngineGeometry.subjectBoxesOverlap(unit, other) &&
        AutoMovieEngineGeometry.subjectBoxesOverlap(other, unit),
    ),
  );
  const inner: IAutoMovieSubjectBox = box(0.25, 0.25, 0.25, 0.75, 0.75, 0.75);
  TestValidator.predicate(
    "a nested box overlaps in either order",
    AutoMovieEngineGeometry.subjectBoxesOverlap(unit, inner) &&
      AutoMovieEngineGeometry.subjectBoxesOverlap(inner, unit),
  );
  const next: number = 1 + Number.EPSILON;
  const apart: IAutoMovieSubjectBox[] = [
    box(next, 0, 0, 2, 1, 1),
    box(0, next, 0, 1, 2, 1),
    box(0, 0, next, 1, 1, 2),
  ];
  TestValidator.predicate(
    "one step past a face separates the boxes",
    apart.every(
      (other: IAutoMovieSubjectBox): boolean =>
        !AutoMovieEngineGeometry.subjectBoxesOverlap(unit, other) &&
        !AutoMovieEngineGeometry.subjectBoxesOverlap(other, unit),
    ),
  );
}

/** An axis-aligned box from its minimum and maximum corners, metres. */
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
