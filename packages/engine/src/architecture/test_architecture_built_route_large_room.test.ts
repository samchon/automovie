import { AutoMovieEngineBuiltRoute } from "@automovie/engine";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltRoute,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { planRingClearance } from "../../../../tooling/test-runner/src/support/engine/planRingClearance";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Plan diagonally across a 40 m hall standing on a staggered grid of 100 square
 * columns, the case the planner's spatial index of floor edges exists for.
 *
 * Scenarios:
 *
 * 1. The route joins the two given corners of the hall.
 * 2. Every segment keeps the 0.25 m radius off the hall's walls and off every one
 *    of the 100 columns, checked against each ring directly. An index that
 *    skipped a nearby edge would let a segment graze a column.
 */
export function test_architecture_built_route_large_room(): void {
  const radius: number = 0.25;
  const columns: IAutoMovieVector3[][] = [];
  for (let i: number = 0; i < 10; ++i)
    for (let j: number = 0; j < 10; ++j) {
      const x: number = 2 + i * 4 + (j % 2) * 0.7;
      const z: number = 2 + j * 4 + (i % 3) * 0.4;
      columns.push([
        { x, y: 0, z },
        { x: x + 0.6, y: 0, z },
        { x: x + 0.6, y: 0, z: z + 0.6 },
        { x, y: 0, z: z + 0.6 },
      ]);
    }
  const outer: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 40, y: 0, z: 0 },
    { x: 40, y: 0, z: 40 },
    { x: 0, y: 0, z: 40 },
  ];
  const result: IAutoMovieBuiltRoute.IResult = AutoMovieEngineBuiltRoute.plan(
    hall(outer, columns),
    {
      from: { space: "hall", point: { x: 0.5, y: 0, z: 0.5 } },
      to: { space: "hall", point: { x: 39.5, y: 0, z: 39.3 } },
      radius,
      height: 1.7,
      at: 0,
      tolerance: 0.01,
    },
  );
  if (result.success === false)
    throw new Error(`expected a route, got ${JSON.stringify(result)}`);
  const waypoints: IAutoMovieVector3[] = result.value.waypoints;
  TestValidator.predicate(
    "the route joins the two corners",
    vclose(waypoints[0]!, { x: 0.5, y: 0, z: 0.5 }) &&
      vclose(waypoints[waypoints.length - 1]!, { x: 39.5, y: 0, z: 39.3 }),
  );
  TestValidator.predicate(
    "every segment keeps the radius off the walls and all 100 columns",
    waypoints.every(
      (point: IAutoMovieVector3, index: number): boolean =>
        index === 0 ||
        [outer, ...columns].every(
          (ring: readonly IAutoMovieVector3[]): boolean =>
            planRingClearance(ring, waypoints[index - 1]!, point) >=
            radius - 1e-9,
        ),
    ),
  );
}

/*
 * One room whose single floor is the outer ring with the columns as holes.
 */
function hall(
  outer: readonly IAutoMovieVector3[],
  columns: readonly IAutoMovieVector3[][],
): IAutoMovieBuiltEnvironment {
  return {
    version: 1,
    id: "columns",
    units: "meter",
    buildings: [{ id: "unit", element: "root", space: "site" }],
    models: [],
    modelReferences: [],
    elements: [
      {
        id: "root",
        kind: "building",
        parent: null,
        transform: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        model: null,
        space: "site",
      },
    ],
    spaces: [
      { id: "site", kind: "building", parent: null, cells: [] },
      { id: "hall", kind: "room", parent: "site", cells: [] },
    ],
    boundaries: [],
    openings: [],
    connectors: [],
    surfaces: [
      {
        space: "hall",
        surface: {
          id: "hall-floor",
          kind: "floor",
          polygon: [...outer],
          holes: columns.map(
            (column: readonly IAutoMovieVector3[]): IAutoMovieVector3[] => [
              ...column,
            ],
          ),
          height: { kind: "constant", value: 0 },
        },
      },
    ],
    walkable: ["hall-floor"],
  };
}
