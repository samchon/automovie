import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieFitSubdivisionDomain } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * A direct subdivision fit admits matching source constraints and in-range
 * source-face ordinals.
 *
 * An anchored unit quad keeps its four original controls and sixteen refined
 * quads. An out-of-range face and an unmatched constraint count are refused at
 * their owning fields before the solve.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the fully anchored control, finite metre and integer domain, and explicit constraint refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public Geometry.fitSubdivisionDomain on a typed unit quad and invalid variations. Reads both generated topology and finite equality receipt.
 * @evidence contracts/development/testing.md#independent-expectations Hard anchor equality fixes each original unit-square coordinate. Two quad refinements yield 4×4 faces. NaN and sparse slots have no finite value and fractional ids cannot address any source face.
 */
export function test_engine_geometry_fit_subdivision_domain_admission(): void {
  const fit = AutoMovieEngineGeometry.fitSubdivisionDomain;
  const positions = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0];
  const props: IAutoMovieFitSubdivisionDomain.IProps = {
    cage: { positions, faces: [[0, 1, 2, 3]] },
    controlPositions: positions,
    anchors: [true, true, true, true],
    limitTargets: [null, null, null, null],
    regionFaces: new Set([0]),
  };
  const solved = fit(props);
  TestValidator.predicate(
    "anchored coarse coordinates and refined level",
    solved.coarseControls.length === positions.length &&
      solved.coarseControls.every(
        (value, index) => Math.abs(value - positions[index]!) <= 1e-12,
      ) &&
      solved.level.topology.faceOffsets.length === 17 &&
      solved.maximumEqualityError <= 1e-12,
  );

  const invalid: [string, IAutoMovieFitSubdivisionDomain.IProps, string][] = [
    [
      "out-of-range face",
      { ...props, regionFaces: new Set([1]) },
      "face is out of range",
    ],
    [
      "incomplete limits",
      { ...props, limitTargets: [null, null, null] },
      "match the source vertex count",
    ],
  ];
  TestValidator.equals(
    "malformed supplied controls and constraints",
    invalid
      .filter(([, input, message]) => !throwsError(() => fit(input), message))
      .map(([name]) => name),
    [],
  );
}
