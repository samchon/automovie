import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshTopology,
} from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { PROCEDURAL_TEST_SQUARE as square } from "../../../../test/src/features/internal/PROCEDURAL_TEST_SQUARE";
import { throwsError } from "../../../../test/src/features/internal/predicates";

/**
 * `extrudeProfile` extrudes a convex profile into one closed prism centred on
 * its depth.
 *
 * Fixture: the 2 m procedural test square, depth 0.5 m.
 *
 * Scenarios:
 *
 * 1. 8 vertices and 12 triangles, z from -0.25 to 0.25, watertight, volume 2 x 2 x
 *    0.5 = 2 within 1e-12; it rebuilds to the same numbers.
 * 2. The same corners in a bow-tie order extrude to the same prism (their hull).
 * 3. The primitive box tessellation (2 x 2 x 0.2) keeps its 24 vertices and 12
 *    triangles.
 * 4. A nonpositive depth ("must be > 0"), three collinear points ("three
 *    non-collinear points"), an interior point and an L-shaped concave profile
 *    ("must be convex") are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names prism counts, depth and volume, input reordering, unchanged box geometry and invalid cases.
 * @evidence contracts/development/testing.md#behavioral-verification Extrudes the convex square and reordered input, reads the emitted buffers and topology, and exercises depth and convexity refusals.
 * @evidence contracts/development/testing.md#independent-expectations The square prism has volume 2 and centred z limits ±0.25. Two quads for its ends and four side quads give 12 triangles. Its vertex set is unaffected by order.
 */
export function test_engine_geometry_extrude_profile(): void {
  // 1.
  const prism: IAutoMovieMesh = AutoMovieEngineGeometry.extrudeProfile({
    profile: square,
    depth: 0.5,
  });
  const topology: IAutoMovieMeshTopology =
    AutoMovieEngineGeometry.inspectMeshTopology(prism);
  const z: number[] = prism.positions.filter(
    (_: number, i: number): boolean => i % 3 === 2,
  );
  TestValidator.equals(
    "counts",
    [prism.positions.length, prism.indices!.length],
    [8 * 3, 12 * 3],
  );
  TestValidator.equals(
    "depth",
    [Math.min(...z), Math.max(...z)],
    [-0.25, 0.25],
  );
  TestValidator.predicate(
    "closed",
    topology.watertight && Math.abs(topology.volume - 2) <= 1e-12,
  );
  TestValidator.equals(
    "deterministic",
    AutoMovieEngineGeometry.extrudeProfile({ profile: square, depth: 0.5 }),
    prism,
  );

  // 2.
  TestValidator.equals(
    "bow-tie",
    AutoMovieEngineGeometry.extrudeProfile({
      profile: [
        { x: -1, y: -1 },
        { x: 1, y: 1 },
        { x: 1, y: -1 },
        { x: -1, y: 1 },
      ],
      depth: 0.5,
    }),
    prism,
  );

  // 3.
  const box = AutoMovieEngineGeometry.tessellate({
    type: "box",
    width: 2,
    height: 2,
    depth: 0.2,
  });
  TestValidator.equals(
    "primitive box",
    [box.positions.length, box.indices.length],
    [24 * 3, 12 * 3],
  );

  // 4.
  for (const [label, input, message] of [
    ...[Number.NEGATIVE_INFINITY, -1, 0].map(
      (
        depth: number,
      ): [
        string,
        Parameters<typeof AutoMovieEngineGeometry.extrudeProfile>[0],
        string,
      ] => [
        `depth ${depth}`,
        { profile: square, depth },
        "extrusion depth must be > 0",
      ],
    ),
    [
      "collinear",
      {
        profile: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 2, y: 0 },
        ],
        depth: 1,
      },
      "profile needs at least three non-collinear points",
    ],
    [
      "interior point",
      { profile: [...square, { x: 0, y: 0 }], depth: 1 },
      "profile must be convex and contain no interior points",
    ],
    [
      "concave",
      {
        profile: [
          { x: 0, y: 0 },
          { x: 3, y: 0 },
          { x: 3, y: 1 },
          { x: 1, y: 1 },
          { x: 1, y: 3 },
          { x: 0, y: 3 },
        ],
        depth: 1,
      },
      "profile must be convex and contain no interior points",
    ],
  ] satisfies [
    string,
    Parameters<typeof AutoMovieEngineGeometry.extrudeProfile>[0],
    string,
  ][])
    TestValidator.predicate(
      label,
      throwsError(
        (): unknown => AutoMovieEngineGeometry.extrudeProfile(input),
        message,
      ),
    );
}
