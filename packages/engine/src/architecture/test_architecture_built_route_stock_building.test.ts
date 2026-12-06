import { AutoMovieEngineBuiltRoute } from "@automovie/engine";
import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltRoute,
  IAutoMovieEnvironment,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieArchetypeEnvironment } from "../../../archetypes/src/environments/AutoMovieArchetypeEnvironment";
import { planRingClearance } from "../../../../tooling/test-runner/src/support/engine/planRingClearance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Plan through the stock building as a writer would: its swinging door is a
 * passage that opens with the leaf, and its stair flight is never walked
 * under.
 *
 * Scenarios:
 *
 * 1. The office's door swings 90 degrees from second 0 to 0.9, so it clears the
 *    doorway at second 0.9. Its passage connector opens then, like its
 *    threshold surface.
 * 2. At second 0.5 the office is refused with the door as a closed connector.
 * 3. At second 1 the office reaches the upper hall through the door and the stair
 *    as floor, passage, floor, stair and floor legs, and every floor leg keeps
 *    the radius off its surface's edges.
 * 4. The ground hall leg runs from the door to the foot of the stair, whose
 *    straight line passes under the flight; it keeps the radius off the
 *    flight's footprint instead.
 */
export function test_architecture_built_route_stock_building(): void {
  const radius: number = 0.25;
  const site: IAutoMovieEnvironment = AutoMovieArchetypeEnvironment.create({
    id: "route-test",
    items: { home: { use: stockBuilding(), at: { x: 0, y: 0, z: 0 } } },
  });
  const stock: IAutoMovieBuiltEnvironment = site.builtEnvironments[0]!;
  const door: IAutoMovieBuiltConnector | undefined = stock.connectors.find(
    (connector: IAutoMovieBuiltConnector): boolean =>
      connector.id === "ground/door",
  );
  TestValidator.predicate(
    "the swinging door is a passage between the hall and the office, open from second 0.9",
    door !== undefined &&
      door.kind === "passage" &&
      door.from === "ground/hall" &&
      door.to === "ground/office" &&
      nclose(door.availableFrom!, 0.9, 1e-12),
  );
  const props: Omit<IAutoMovieBuiltRoute.IProps, "at"> = {
    from: { space: "ground/office", point: { x: 7.5, y: 0, z: 2 } },
    to: { space: "upper/hall", point: { x: 3, y: 0, z: 3.2 } },
    radius,
    height: 1.7,
    tolerance: 0.01,
  };

  const early: IAutoMovieBuiltRoute.IResult = AutoMovieEngineBuiltRoute.plan(
    stock,
    { ...props, at: 0.5 },
  );
  TestValidator.predicate(
    "before the leaf clears the doorway the door is a closed connector",
    early.success === false &&
      early.type === "unreachable" &&
      early.reached.join() === "ground/office" &&
      early.blockers.length === 1 &&
      early.blockers[0]!.type === "closed-connector" &&
      early.blockers[0]!.connector === "ground/door",
  );

  const result: IAutoMovieBuiltRoute.IResult = AutoMovieEngineBuiltRoute.plan(
    stock,
    { ...props, at: 1 },
  );
  if (result.success === false)
    throw new Error(`expected a route, got ${JSON.stringify(result)}`);
  const tour: IAutoMovieBuiltRoute.IRoute = result.value;
  TestValidator.equals(
    "the stock office reaches the upper hall by its door and stair",
    tour.legs.map((leg: IAutoMovieBuiltRoute.ILeg): string =>
      leg.type === "floor"
        ? `floor:${leg.space}`
        : `${leg.kind}:${leg.connector}`,
    ),
    [
      "floor:ground/office",
      "passage:ground/door",
      "floor:ground/hall",
      "stair:stairs/main",
      "floor:upper/hall",
    ],
  );
  TestValidator.predicate(
    "every stock floor leg keeps the radius off its surface's edges",
    tour.legs.every((leg: IAutoMovieBuiltRoute.ILeg): boolean => {
      if (leg.type !== "floor") return true;
      const surface: IAutoMovieSurface = stock.surfaces.find(
        (entry: IAutoMovieBuiltEnvironment["surfaces"][number]): boolean =>
          entry.surface.id === leg.surface,
      )!.surface;
      return clearOf(
        [surface.polygon, ...(surface.holes ?? [])],
        leg.waypoints,
        radius,
      );
    }),
  );
  TestValidator.predicate(
    "the ground hall leg keeps the radius off the stair flight's footprint",
    clearOf([FLIGHT], tour.legs[2]!.waypoints, radius),
  );
}

/*
 * The stair run from (1, 1.5) to (5, 1.5), 1 m wide, in plan.
 */
const FLIGHT: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 1 },
  { x: 5, y: 0, z: 1 },
  { x: 5, y: 0, z: 2 },
  { x: 1, y: 0, z: 2 },
];

/*
 * The stock building of the floor-plan unit: a hall, an office through a door
 * that swings open by second 0.9, and a 20-step stair to an upper
 * hall.
 */
function stockBuilding(): ReturnType<
  typeof AutoMovieArchetypeEnvironment.building
> {
  return AutoMovieArchetypeEnvironment.building({
    type: "levels",
    levels: [
      {
        id: "ground",
        rooms: {
          hall: {
            type: "rectangle",
            value: { x: 0, z: 0, width: 6, depth: 4 },
          },
          office: {
            type: "rectangle",
            value: { x: 6, z: 1, width: 3, depth: 2 },
          },
        },
        openings: [
          {
            id: "door",
            kind: "door",
            between: { from: "hall", to: "office" },
            swing: { from: 0, to: 0.9, degrees: 90 },
          },
        ],
      },
      {
        id: "upper",
        elevation: 3.4,
        rooms: {
          hall: {
            type: "rectangle",
            value: { x: 0, z: 0, width: 6, depth: 4 },
          },
        },
      },
    ],
    stairs: [
      {
        id: "main",
        from: { level: "ground", room: "hall" },
        to: { level: "upper", room: "hall" },
        run: { from: { x: 1, z: 1.5 }, to: { x: 5, z: 1.5 } },
        width: 1,
        steps: 20,
      },
    ],
  });
}

/*
 * Does every segment of the polyline keep at least the radius in plan from
 * every edge of the rings?
 */
function clearOf(
  rings: readonly (readonly IAutoMovieVector3[])[],
  points: readonly IAutoMovieVector3[],
  radius: number,
): boolean {
  return points.every(
    (point: IAutoMovieVector3, index: number): boolean =>
      index === 0 ||
      rings.every(
        (ring: readonly IAutoMovieVector3[]): boolean =>
          planRingClearance(ring, points[index - 1]!, point) >= radius - 1e-9,
      ),
  );
}
