import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { equalGeometryTestValues } from "../../../../test/src/features/internal/equalGeometryTestValues";
import { throwsError } from "../../../../test/src/features/internal/predicates";

/**
 * Invalid correspondence cannot be laundered into a finite rigid result.
 * Scenarios:
 *
 * 1. Misaligned buffers and absent, duplicate or outside vertices refuse.
 * 2. Unrepresentable centering refuses.
 * 3. A following valid call remains usable, and unused coordinates do not enter
 *    the fit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers malformed XYZ correspondence, finite centering and a later valid fit.
 * @evidence contracts/development/testing.md#behavioral-verification Calls fitRigidMeshTransform directly on misaligned buffers, invalid vertex selections and coordinates that overflow centering. A separate valid selection skips unselected coordinates.
 * @evidence contracts/development/testing.md#independent-expectations Vertex 2 lies past a two-vertex buffer. The valid pair has target centroid (0.5, 1, 0), and selecting one vertex keeps its exact target.
 */
export function test_engine_math_rigid_mesh_transform_admission(): void {
  interface IFixture {
    reference: number[];
    target: number[];
    vertices: number[];
  }
  const valid: IFixture = {
    reference: [0, 0, 0, 1, 0, 0],
    target: [0, 1, 0, 1, 1, 0],
    vertices: [0, 1],
  };
  const invalid: IFixture[] = [
    { ...valid, target: [0, 0, 0] },
    { ...valid, reference: [0], target: [0] },
    ...[[], [0, 0], [-1], [2]].map(
      (
        vertices: number[],
      ): IFixture => ({
        ...valid,
        vertices,
      }),
    ),
    {
      ...valid,
      reference: [
        -Number.MAX_VALUE,
        0,
        0,
        Number.MAX_VALUE,
        0,
        0,
        Number.MAX_VALUE,
        0,
        0,
      ],
      target: [0, 0, 0, 1, 0, 0, 2, 0, 0],
      vertices: [0, 1, 2],
    },
  ];
  for (const input of invalid)
    TestValidator.predicate(
      "invalid rigid fit refuses",
      throwsError(
        () =>
          AutoMovieEngineMath.prepareFitRigidMeshTransform(
            input.reference,
            input.vertices,
          )(input.target),
        "Rigid fitting",
      ),
    );
  TestValidator.predicate(
    "recovery centroid",
    equalGeometryTestValues(
      AutoMovieEngineMath.prepareFitRigidMeshTransform(
        valid.reference,
        valid.vertices,
      )(valid.target).targetCenter,
      {
        x: 0.5,
        y: 1,
        z: 0,
      },
    ),
  );
  TestValidator.predicate(
    "unused data is outside the correspondence",
    equalGeometryTestValues(
      AutoMovieEngineMath.prepareFitRigidMeshTransform(
        [1, 2, 3, 100, 200, 300],
        [0],
      )([4, 5, 6, 400, 500, 600]).targetCenter,
      { x: 4, y: 5, z: 6 },
    ),
  );
}
