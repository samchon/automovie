import {
  AutoMovieEngineNavigationMesh,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Walk an alternating passage between two walls that meet opposite boundaries.
 *
 * Scenarios:
 * 1. A full crossing reaches each body-clearance corner in travel order.
 * 2. Departure and arrival can sit on portal planes, including a required turn
 *    at either endpoint. A walk along one portal plane stays direct.
 * 3. A local detour in a long corridor takes only the selected wall's corners.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the corridor, its endpoint planes, and the local detour.
 * @evidence contracts/development/testing.md#behavioral-verification Queries the public mesh in both directions, tests direct coverage and checks every detour waypoint and length.
 * @evidence contracts/development/testing.md#independent-expectations Expanded wall edges are exactly one metre from their authored coordinates. The short detour has two diagonal legs with components 1 and 5 and a four-metre middle leg.
 */
export function test_engine_space_navigation_mesh_staggered_walls(): void {
  const mesh = AutoMovieEngineNavigationMesh.prepare({
    area: {
      outer: AutoMovieEngineSpace.footprintRing(rectangle(0, 0, 20, 10)),
      holes: [],
    },
    radius: 1,
    height: 2,
    obstacles: [
      { footprint: rectangle(4, 0, 6, 6) },
      { footprint: rectangle(12, 4, 14, 10) },
    ],
  });
  if (!mesh.success) throw new Error(mesh.fix);
  const paths: readonly (readonly IAutoMovieVector3[])[] = [
    [
      point(2, 2),
      point(3, 7),
      point(7, 7),
      point(11, 3),
      point(15, 3),
      point(18, 8),
    ],
    [point(7, 8), point(11, 3), point(15, 3), point(15, 8)],
    [point(11, 8), point(11, 3), point(15, 3), point(18, 8)],
  ];
  for (const path of paths) checkRoutes(mesh.value, path);
  const seam: readonly IAutoMovieVector3[] = [point(11, 8), point(11, 2)];
  TestValidator.predicate(
    "same portal plane is direct",
    mesh.value.clear(seam[0]!, seam[1]!),
  );
  checkRoutes(mesh.value, seam);

  const wallCount: number = 64;
  const longMesh = AutoMovieEngineNavigationMesh.prepare({
    area: {
      outer: AutoMovieEngineSpace.footprintRing(
        rectangle(0, 0, wallCount * 8 + 6, 10),
      ),
      holes: [],
    },
    radius: 1,
    height: 2,
    obstacles: Array.from({ length: wallCount }, (_, index) => {
      const x: number = 4 + index * 8;
      return {
        footprint:
          index % 2 === 0
            ? rectangle(x, 0, x + 2, 6)
            : rectangle(x, 4, x + 2, 10),
      };
    }),
  });
  if (!longMesh.success) throw new Error(longMesh.fix);
  const x: number = 4 + 42 * 8;
  const detour: readonly IAutoMovieVector3[] = [
    point(x - 2, 2),
    point(x - 1, 7),
    point(x + 3, 7),
    point(x + 4, 2),
  ];
  TestValidator.predicate(
    "wall blocks the local segment",
    !longMesh.value.clear(detour[0]!, detour[3]!),
  );
  checkRoutes(longMesh.value, detour, 2 * Math.hypot(1, 5) + 4);
}

function checkRoutes(
  mesh: AutoMovieEngineNavigationMesh.IPrepared,
  expected: readonly IAutoMovieVector3[],
  length?: number,
): void {
  for (const path of [expected, [...expected].reverse()]) {
    const route = mesh.route(path[0]!, path[path.length - 1]!);
    if (!route.success) throw new Error(route.fix);
    TestValidator.predicate(
      "wall clearance at every bend",
      route.value.waypoints.length === path.length &&
        route.value.waypoints.every((waypoint, i) =>
          vclose(waypoint, path[i]!, 1e-12),
        ),
    );
    if (length !== undefined)
      TestValidator.predicate(
        "shortest local length",
        nclose(route.value.length, length, 1e-12),
      );
  }
}

function rectangle(
  left: number,
  near: number,
  right: number,
  far: number,
): readonly IAutoMovieVector3[] {
  return [
    point(left, near),
    point(left, far),
    point(right, far),
    point(right, near),
  ];
}

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}
