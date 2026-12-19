import { planRingClearance } from "@automovie/config";
import { AutoMovieCoreBuiltRoute } from "@automovie/core";
import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltRoute,
  IAutoMovieEnvironmentContent,
  IAutoMovieSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";

describe("AutoMovieCoreBuiltRoute.plan stock buildings", (): void => {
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
   * standing open or closed, and a 20-step stair to an upper hall.
   */
  function stockBuilding(open: boolean): IAutoMovieEnvironmentContent {
    return requireArchetypeFixture(
      AutoMovieArchetypeEnvironment.building({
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
                ...(open ? { open: 90 } : {}),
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
      }),
    );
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

  /**
   * Plan through the stock building as a writer would: a door standing open is
   * a passage, and the stair flight is never walked under.
   *
   * Scenarios:
   *
   * 1. The office's door stands open at 90 degrees, so it is a passage.
   * 2. With the door closed, the office reaches no other space.
   * 3. With it open, the office reaches the upper hall through the door and the
   *    stair as floor, passage, floor, stair and floor legs, and every floor leg
   *    keeps the radius off its surface's edges.
   * 4. The ground hall leg runs from the door to the foot of the stair, whose
   *    straight line passes under the flight; it keeps the radius off the
   *    flight's footprint instead.
   */
  test("plan through the stock building as a writer would: a door standing open is a passage, and the stair flight is never walked under", (): void => {
    const radius: number = 0.25;
    function site(open: boolean): IAutoMovieBuiltEnvironment {
      const assembled: ReturnType<typeof AutoMovieArchetypeEnvironment.create> =
        AutoMovieArchetypeEnvironment.create({
          id: "route-test",
          entries: [
            {
              id: "home",
              place: { offset: { x: 0, y: 0, z: 0 } },
              content: stockBuilding(open),
            },
          ],
        });
      assert.ok(assembled.success);
      return assembled.value.builtEnvironments[0]!;
    }
    const stock: IAutoMovieBuiltEnvironment = site(true);
    const door: IAutoMovieBuiltConnector | undefined = stock.connectors.find(
      (connector: IAutoMovieBuiltConnector): boolean =>
        connector.id === "ground/door",
    );
    assert.ok(door !== undefined &&
        door.kind === "passage" &&
        door.from === "ground/hall" &&
        door.to === "ground/office", "the open door is a passage between the hall and the office");
    const props: IAutoMovieBuiltRoute.IProps = {
      from: { space: "ground/office", point: { x: 7.5, y: 0, z: 2 } },
      to: { space: "upper/hall", point: { x: 3, y: 0, z: 3.2 } },
      radius,
      height: 1.7,
      tolerance: 0.01,
      at: 0,
    };

    const shut: IAutoMovieBuiltRoute.IResult = AutoMovieCoreBuiltRoute.plan(
      site(false),
      props,
    );
    const shutError: IAutoMovieBuiltRoute.IError | undefined =
      shut.success ? undefined : shut.errors[0];
    assert.ok(shutError?.kind === "unreachable" &&
        shutError.reached.join() === "ground/office", "the closed door keeps the office apart");

    const result: IAutoMovieBuiltRoute.IResult = AutoMovieCoreBuiltRoute.plan(
      stock,
      props,
    );
    if (result.success === false)
      throw new Error(`expected a route, got ${JSON.stringify(result)}`);
    assert.ok(result.value.type === "complete");
    const tour: IAutoMovieBuiltRoute.IRoute = result.value.route;
    assert.deepEqual(tour.legs.map((leg: IAutoMovieBuiltRoute.ILeg): string =>
        leg.type === "floor"
          ? `floor:${leg.space}`
          : `${leg.kind}:${leg.connector}`,
      ), [
        "floor:ground/office",
        "passage:ground/door",
        "floor:ground/hall",
        "stair:stairs/main",
        "floor:upper/hall",
      ], "the stock office reaches the upper hall by its door and stair");
    assert.ok(tour.legs.every((leg: IAutoMovieBuiltRoute.ILeg): boolean => {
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
      }), "every stock floor leg keeps the radius off its surface's edges");
    assert.ok(clearOf([FLIGHT], tour.legs[2]!.waypoints, radius), "the ground hall leg keeps the radius off the stair flight's footprint");
  });
});
