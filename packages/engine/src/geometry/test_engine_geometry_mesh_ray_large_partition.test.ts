import { AutoMovieEngineGeometry } from "@automovie/engine";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

/**
 * Every face remains reachable across a sampled median partition.
 *
 * @evidence contracts/development/common.md#meaningful-documentation A permutation of 607 separated faces exercises the large-range selection branch.
 * @evidence contracts/development/testing.md#behavioral-verification Casts through each face of one prepared public caster at an inclusive distance.
 * @evidence contracts/development/testing.md#independent-expectations Each ray starts one metre above the interior of exactly one horizontal triangle, whose input ordinal is known.
 */
export function test_engine_geometry_mesh_ray_large_partition(): void {
  const positions: number[] = [];
  const origins: [number, number, number][] = [];
  for (let ordinal = 0; ordinal < 607; ++ordinal) {
    const x: number = 2 * ((ordinal * 307) % 607);
    positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
    origins.push([x + 0.25, 0.25, 1]);
  }
  const caster = AutoMovieEngineGeometry.createMeshRayCaster({
    positions,
    indices: null,
    normals: null,
    uvs: null,
    skin: null,
  });
  for (const [triangle, origin] of origins.entries()) {
    const hit = caster.nearestHit(origin, [0, 0, -1], 1, 1);
    TestValidator.predicate(
      `one metre above triangle ${triangle}`,
      hit?.triangle === triangle && hit.distance === 1,
    );
  }
}
