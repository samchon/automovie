import { AutoMovieEngineBuiltRoute } from "@automovie/engine";
import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltRoute,
  IAutoMovieCrowdAgent,
  IAutoMovieFollowPathMotion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { planRingClearance } from "../../../../tooling/test-runner/src/support/engine/planRingClearance";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Plan clear routes through built environments, resolve equal routes the same
 * way whatever the record order, read time and height, and refuse unreachable
 * goals by cause.
 *
 * Scenarios:
 *
 * 1. Office to gallery crosses a doorway connector and a stair in that order, ends
 *    at both given points, carries each floor's height, and feeds the
 *    follow-path and crowd-goal contracts unchanged. The stair leg starts one
 *    radius before the flight's foot, because the flight is an obstacle on the
 *    hall floor, and no hall segment comes within the radius of it.
 * 2. A route past a square column keeps the 0.25 m radius off every hall and
 *    column edge, is no shorter than the closed-form tangent-and-arc route and
 *    within 1% of it.
 * 3. That column is centred on the route's line, so both sides tie; the route
 *    takes the lower-x side, and it is unchanged with the column ring rotated
 *    and reversed, the column staged as an obstacle instead of a hole beside a
 *    crate in either order, and the connectors reversed. A connector stop on a
 *    reflex floor corner steps off the same way whatever vertex the floor ring
 *    starts at.
 * 4. A goal off the floor, a goal 0.1 m from a wall, a doorway narrower than the
 *    disc, a door without a connector and a floor closed by an obstacle are
 *    each refused with their own type and blocker; a zero radius throws.
 * 5. Time: a door that opens at second 2 is a closed connector at second 1 and is
 *    walked through at second 2; a start on a floor available only later is
 *    unavailable, and a hall floor available only later leaves the door's hall
 *    stop an unavailable landing.
 * 6. Height and drive: a mover taller than the 2.1 m door meets a low connector;
 *    an office whose volume is 2 m high beside the door gives a 2.05 m mover a
 *    low landing there and a low-headroom start; a door driven in reverse is a
 *    one-way connector into the office and still walked out of it.
 */
export function test_architecture_built_route(): void {
  const radius: number = 0.25;
  const environment: IAutoMovieBuiltEnvironment = levels();

  // 1. Reachability across a doorway and a stair.
  const climb: IAutoMovieBuiltRoute.IRoute = expectRoute(
    AutoMovieEngineBuiltRoute.plan(environment, {
      ...MOVER,
      from: { space: "office", point: { x: 13, y: 0, z: 3 } },
      to: { space: "gallery", point: { x: 8, y: 0, z: 1 } },
      tolerance: 0.01,
    }),
  );
  TestValidator.equals(
    "office to gallery runs floor, door, floor, stair, floor",
    climb.legs.map((leg: IAutoMovieBuiltRoute.ILeg): string =>
      leg.type === "floor"
        ? `floor:${leg.space}`
        : `${leg.kind}:${leg.connector}`,
    ),
    [
      "floor:office",
      "passage:door",
      "floor:hall",
      "stair:stair",
      "floor:gallery",
    ],
  );
  TestValidator.predicate(
    "the route starts and ends at the given points on their floors",
    vclose(climb.waypoints[0]!, { x: 13, y: 0, z: 3 }) &&
      vclose(climb.waypoints[climb.waypoints.length - 1]!, {
        x: 8,
        y: 3,
        z: 1,
      }),
  );
  TestValidator.predicate(
    "the doorway leg steps one radius onto each floor through the wall",
    ((): boolean => {
      const door: IAutoMovieBuiltRoute.ILeg = climb.legs[1]!;
      return (
        door.waypoints.length === 2 &&
        vclose(door.waypoints[0]!, { x: 10.2 + radius, y: 0, z: 3 }) &&
        vclose(door.waypoints[1]!, { x: 10 - radius, y: 0, z: 3 })
      );
    })(),
  );
  TestValidator.predicate(
    "the stair leg runs from one radius before its foot to one radius past the stairwell rim",
    ((): boolean => {
      const stair: IAutoMovieBuiltRoute.ILeg = climb.legs[3]!;
      return (
        vclose(stair.waypoints[0]!, { x: 1 - radius, y: 0, z: 1 }) &&
        vclose(stair.waypoints[stair.waypoints.length - 1]!, {
          x: 3.5 + radius,
          y: 3,
          z: 1,
        })
      );
    })(),
  );
  TestValidator.predicate(
    "no hall segment comes within the radius of the stair flight",
    ((): boolean => {
      const hall: IAutoMovieBuiltRoute.ILeg = climb.legs[2]!;
      return hall.waypoints.every(
        (point: IAutoMovieVector3, index: number): boolean =>
          index === 0 ||
          planRingClearance(FLIGHT, hall.waypoints[index - 1]!, point) >=
            radius - 1e-9,
      );
    })(),
  );
  TestValidator.predicate(
    "the total is the 3D length of the waypoint polyline",
    nclose(climb.length, polylineLength(climb.waypoints), 1e-9),
  );
  const steering: IAutoMovieCrowdAgent["goal"] = climb.waypoints;
  const following: IAutoMovieFollowPathMotion.IProps["waypoints"] =
    climb.waypoints;
  TestValidator.equals(
    "the waypoints are what a crowd goal and a followed path take",
    [(steering as readonly IAutoMovieVector3[]).length, following.length],
    [climb.waypoints.length, climb.waypoints.length],
  );

  // 2. Clearance round a column, against the closed form.
  const from: IAutoMovieVector3 = { x: 5, y: 0, z: 0.5 };
  const to: IAutoMovieVector3 = { x: 5, y: 0, z: 5.5 };
  const pass: IAutoMovieBuiltRoute.IRoute = expectRoute(
    AutoMovieEngineBuiltRoute.plan(environment, {
      ...MOVER,
      from: { space: "hall", point: from },
      to: { space: "hall", point: to },
      tolerance: 0.05,
    }),
  );
  TestValidator.predicate(
    "every segment keeps the radius off the hall walls and the column",
    pass.waypoints.every(
      (point: IAutoMovieVector3, index: number): boolean =>
        index === 0 ||
        [HALL, COLUMN].every(
          (ring: readonly IAutoMovieVector3[]): boolean =>
            planRingClearance(ring, pass.waypoints[index - 1]!, point) >=
            radius - 1e-9,
        ),
    ),
  );
  // From (5, 0.5) the route is tangent to the radius circle round the corner
  // (4.5, 2.5), arcs to the column's west face, runs its 1 m side at
  // x = 4.25 and mirrors to (5, 5.5).
  const reach: number = Math.hypot(0.5, 2);
  const tangent: number = Math.sqrt(reach * reach - radius * radius);
  const arc: number =
    Math.atan2(2, -0.5) + Math.asin(radius / reach) - Math.PI / 2;
  const exact: number = 1 + 2 * (tangent + radius * arc);
  TestValidator.predicate(
    "the clear route is the tangent-and-arc length within 1%",
    pass.length >= exact - 1e-9 && pass.length <= exact * 1.01,
  );

  // 3. Ties resolve by plan coordinates, not by record order.
  TestValidator.predicate(
    "of two equal sides the route takes the lower-x one",
    pass.waypoints
      .slice(1, -1)
      .every((point: IAutoMovieVector3): boolean => point.x < 5),
  );
  const staged: IAutoMovieBuiltRoute.IObstacle[] = [
    { space: "hall", footprint: COLUMN },
    { space: "hall", footprint: CRATE },
  ];
  const cases: [
    IAutoMovieBuiltEnvironment,
    IAutoMovieBuiltRoute.IObstacle[],
  ][] = [
    [
      levels({ column: [...COLUMN.slice(2), ...COLUMN.slice(0, 2)].reverse() }),
      [],
    ],
    [levels({ column: null }), staged],
    [levels({ column: null }), [...staged].reverse()],
    [levels({ reverseConnectors: true }), []],
  ];
  const variants: IAutoMovieBuiltRoute.IRoute[] = cases.map(
    ([variant, obstacles]: [
      IAutoMovieBuiltEnvironment,
      IAutoMovieBuiltRoute.IObstacle[],
    ]): IAutoMovieBuiltRoute.IRoute =>
      expectRoute(
        AutoMovieEngineBuiltRoute.plan(variant, {
          ...MOVER,
          from: { space: "hall", point: from },
          to: { space: "hall", point: to },
          tolerance: 0.05,
          obstacles,
        }),
      ),
  );
  TestValidator.predicate(
    "rotating or reversing the column, staging it as an obstacle in either order beside a crate or reversing the connectors changes nothing",
    variants.every((variant: IAutoMovieBuiltRoute.IRoute): boolean =>
      samePolyline(variant.waypoints, pass.waypoints),
    ),
  );
  const notches: IAutoMovieBuiltRoute.IRoute[] = [0, 3].map(
    (start: number): IAutoMovieBuiltRoute.IRoute =>
      expectRoute(
        AutoMovieEngineBuiltRoute.plan(notched(start), {
          ...MOVER,
          from: { space: "ell", point: { x: 0.5, y: 0, z: 3.5 } },
          to: { space: "yard", point: { x: 7, y: 0, z: 7 } },
          tolerance: 0,
        }),
      ),
  );
  TestValidator.predicate(
    "a stop on a reflex corner steps off the same way whatever vertex the ring starts at",
    samePolyline(notches[0]!.waypoints, notches[1]!.waypoints) &&
      vclose(notches[0]!.legs[1]!.waypoints[0]!, {
        x: 2 - radius,
        y: 0,
        z: 2,
      }),
  );

  // 4. Refusals by cause.
  const office: IAutoMovieBuiltRoute.IEnd = {
    space: "office",
    point: { x: 13, y: 0, z: 3 },
  };
  const hallEnd: IAutoMovieBuiltRoute.IEnd = {
    space: "hall",
    point: { x: 2, y: 0, z: 3 },
  };
  const outside: IAutoMovieBuiltRoute.IResult = AutoMovieEngineBuiltRoute.plan(
    environment,
    {
      ...MOVER,
      from: office,
      to: { space: "office", point: { x: 20, y: 0, z: 3 } },
      tolerance: 0,
    },
  );
  TestValidator.predicate(
    "a goal beyond the office floor is off-floor",
    outside.success === false &&
      outside.type === "off-floor" &&
      outside.end === "to" &&
      outside.space === "office",
  );
  const cramped: IAutoMovieBuiltRoute.IResult = AutoMovieEngineBuiltRoute.plan(
    environment,
    {
      ...MOVER,
      from: office,
      to: { space: "office", point: { x: 13.9, y: 0, z: 3 } },
      tolerance: 0,
    },
  );
  TestValidator.predicate(
    "a goal 0.1 m from the wall is cramped and says how close",
    cramped.success === false &&
      cramped.type === "cramped" &&
      nclose(cramped.clearance, 0.1, 1e-9),
  );
  const narrow: IAutoMovieBuiltRoute.IBlocker[] | null = blockersOf(
    AutoMovieEngineBuiltRoute.plan(environment, {
      ...MOVER,
      from: office,
      to: hallEnd,
      radius: 0.5,
      tolerance: 0,
    }),
    ["office"],
  );
  TestValidator.predicate(
    "a 0.9 m doorway refuses a 1 m disc as a narrow connector",
    narrow?.length === 1 &&
      narrow[0]!.type === "narrow-connector" &&
      narrow[0]!.connector === "door" &&
      nclose(narrow[0]!.width, 0.9),
  );
  const closet: IAutoMovieBuiltRoute.IBlocker[] | null = blockersOf(
    AutoMovieEngineBuiltRoute.plan(environment, {
      ...MOVER,
      from: hallEnd,
      to: { space: "closet", point: { x: 2, y: 0, z: -1 } },
      tolerance: 0,
    }),
    ["gallery", "hall", "office"],
  );
  TestValidator.equals(
    "a door with no connector is named as the blocker",
    closet,
    [
      {
        type: "opening-without-connector",
        opening: "closet-door",
        from: "hall",
        to: "closet",
      },
    ],
  );
  const split: IAutoMovieBuiltRoute.IBlocker[] | null = blockersOf(
    AutoMovieEngineBuiltRoute.plan(environment, {
      ...MOVER,
      from: office,
      to: hallEnd,
      tolerance: 0,
      obstacles: [
        {
          space: "office",
          footprint: [
            { x: 11.5, y: 0, z: -1 },
            { x: 11.7, y: 0, z: -1 },
            { x: 11.7, y: 0, z: 5.7 },
            { x: 11.5, y: 0, z: 5.7 },
          ],
        },
      ],
    }),
    ["office"],
  );
  TestValidator.equals(
    "a partition leaving a 0.3 m gap splits the office floor",
    split,
    [{ type: "floor-split", space: "office" }],
  );
  TestValidator.predicate(
    "a zero radius throws",
    throwsError(
      (): IAutoMovieBuiltRoute.IResult =>
        AutoMovieEngineBuiltRoute.plan(environment, {
          ...MOVER,
          from: office,
          to: office,
          radius: 0,
          tolerance: 0,
        }),
      "positive radius",
    ),
  );

  // 5. Time.
  const timed: IAutoMovieBuiltEnvironment = levels({ doorOpensAt: 2 });
  TestValidator.equals(
    "a door opening at second 2 is closed at second 1",
    blockersOf(
      AutoMovieEngineBuiltRoute.plan(timed, {
        ...MOVER,
        from: office,
        to: hallEnd,
        tolerance: 0,
        at: 1,
      }),
      ["office"],
    ),
    [{ type: "closed-connector", connector: "door", availableFrom: 2 }],
  );
  TestValidator.equals(
    "the same door is walked through at second 2",
    legKinds(
      AutoMovieEngineBuiltRoute.plan(timed, {
        ...MOVER,
        from: office,
        to: hallEnd,
        tolerance: 0,
        at: 2,
      }),
    ),
    ["floor:office", "passage:door", "floor:hall"],
  );
  const lateOffice: IAutoMovieBuiltRoute.IResult =
    AutoMovieEngineBuiltRoute.plan(levels({ laterFloor: "office" }), {
      ...MOVER,
      from: office,
      to: hallEnd,
      tolerance: 0,
    });
  TestValidator.predicate(
    "a start on a floor available at second 5 is unavailable at second 0",
    lateOffice.success === false &&
      lateOffice.type === "unavailable" &&
      lateOffice.end === "from" &&
      lateOffice.surface === "office-floor" &&
      lateOffice.availableFrom === 5,
  );
  TestValidator.equals(
    "a hall floor available at second 5 leaves the door's hall stop unavailable",
    blockersOf(
      AutoMovieEngineBuiltRoute.plan(levels({ laterFloor: "hall" }), {
        ...MOVER,
        from: office,
        to: { space: "gallery", point: { x: 8, y: 0, z: 1 } },
        tolerance: 0,
      }),
      ["office"],
    ),
    [
      {
        type: "unavailable-landing",
        connector: "door",
        space: "hall",
        surface: "hall-floor",
        availableFrom: 5,
      },
    ],
  );

  // 6. Height and drive.
  TestValidator.equals(
    "a 2.2 m mover meets the 2.1 m door as a low connector",
    blockersOf(
      AutoMovieEngineBuiltRoute.plan(environment, {
        ...MOVER,
        from: office,
        to: hallEnd,
        tolerance: 0,
        height: 2.2,
      }),
      ["office"],
    ),
    [{ type: "low-connector", connector: "door", clearHeight: 2.1 }],
  );
  const lowOffice: IAutoMovieBuiltEnvironment = levels({ lowDoorSide: true });
  TestValidator.equals(
    "a 2.05 m mover finds the office's 2 m end beside the door a low landing",
    blockersOf(
      AutoMovieEngineBuiltRoute.plan(lowOffice, {
        ...MOVER,
        from: hallEnd,
        to: office,
        tolerance: 0,
        height: 2.05,
      }),
      ["gallery", "hall"],
    ),
    [
      { type: "low-landing", connector: "door", space: "office" },
      {
        type: "opening-without-connector",
        opening: "closet-door",
        from: "hall",
        to: "closet",
      },
    ],
  );
  const lowStart: IAutoMovieBuiltRoute.IResult = AutoMovieEngineBuiltRoute.plan(
    lowOffice,
    {
      ...MOVER,
      from: { space: "office", point: { x: 10.6, y: 0, z: 3 } },
      to: hallEnd,
      tolerance: 0,
      height: 2.05,
    },
  );
  TestValidator.predicate(
    "a 2.05 m mover cannot start under the 2 m end",
    lowStart.success === false &&
      lowStart.type === "low-headroom" &&
      lowStart.end === "from" &&
      lowStart.space === "office",
  );
  TestValidator.predicate(
    "the 1.7 m mover walks that office as before",
    sameLegs(
      AutoMovieEngineBuiltRoute.plan(lowOffice, {
        ...MOVER,
        from: office,
        to: hallEnd,
        tolerance: 0,
      }),
      AutoMovieEngineBuiltRoute.plan(environment, {
        ...MOVER,
        from: office,
        to: hallEnd,
        tolerance: 0,
      }),
    ),
  );
  const reversed: IAutoMovieBuiltEnvironment = levels({ doorDrive: "reverse" });
  TestValidator.equals(
    "a door driven in reverse is a one-way connector into the office",
    blockersOf(
      AutoMovieEngineBuiltRoute.plan(reversed, {
        ...MOVER,
        from: hallEnd,
        to: office,
        tolerance: 0,
      }),
      ["gallery", "hall"],
    ),
    [
      {
        type: "one-way-connector",
        connector: "door",
      },
      {
        type: "opening-without-connector",
        opening: "closet-door",
        from: "hall",
        to: "closet",
      },
    ],
  );
  TestValidator.equals(
    "and is walked out of the office",
    legKinds(
      AutoMovieEngineBuiltRoute.plan(reversed, {
        ...MOVER,
        from: office,
        to: hallEnd,
        tolerance: 0,
      }),
    ),
    ["floor:office", "passage:door", "floor:hall"],
  );
}

/*
 * The mover every case plans for unless it says otherwise: a 0.25 m radius,
 * 1.7 m tall, at second 0.
 */
const MOVER: Pick<IAutoMovieBuiltRoute.IProps, "radius" | "height" | "at"> = {
  radius: 0.25,
  height: 1.7,
  at: 0,
};

/*
 * The hall's floor ring: 10 m by 6 m at ground level.
 */
const HALL: readonly IAutoMovieVector3[] = [
  { x: 0, y: 0, z: 0 },
  { x: 10, y: 0, z: 0 },
  { x: 10, y: 0, z: 6 },
  { x: 0, y: 0, z: 6 },
];

/*
 * A 1 m square column centred on x = 5, between the column test's two ends.
 */
const COLUMN: readonly IAutoMovieVector3[] = [
  { x: 4.5, y: 0, z: 2.5 },
  { x: 5.5, y: 0, z: 2.5 },
  { x: 5.5, y: 0, z: 3.5 },
  { x: 4.5, y: 0, z: 3.5 },
];

/*
 * A crate staged in the hall's far corner, clear of the column route.
 */
const CRATE: readonly IAutoMovieVector3[] = [
  { x: 8.5, y: 0, z: 4.5 },
  { x: 9, y: 0, z: 4.5 },
  { x: 9, y: 0, z: 5 },
  { x: 8.5, y: 0, z: 5 },
];

/*
 * The stair flight's plan footprint: its 1 m wide run from x = 1 to 3.5 at
 * z = 1, the gallery's stairwell and the hall floor it stands over.
 */
const FLIGHT: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0.5 },
  { x: 3.5, y: 0, z: 0.5 },
  { x: 3.5, y: 0, z: 1.5 },
  { x: 1, y: 0, z: 1.5 },
];

/*
 * A hall with a column, an office through a 0.9 m by 2.1 m doorway in a 0.2 m
 * wall, a gallery 3 m up a stair, and a closet behind a door without a
 * connector.
 */
function levels(options: ILevelsOptions = {}): IAutoMovieBuiltEnvironment {
  const column: readonly IAutoMovieVector3[] | null =
    options.column === undefined ? COLUMN : options.column;
  const door: IAutoMovieBuiltConnector = {
    id: "door",
    kind: "passage",
    from: "hall",
    to: "office",
    bidirectional: true,
    route: [
      { x: 10, y: 0, z: 3 },
      { x: 10.2, y: 0, z: 3 },
    ],
    width: 0.9,
    clearHeight: 2.1,
    elements: [],
    ...(options.doorOpensAt === undefined
      ? {}
      : { availableFrom: options.doorOpensAt }),
    ...(options.doorDrive === undefined
      ? {}
      : {
          operation: {
            carriages: [],
            states: [{ id: "run", carriages: [], drive: options.doorDrive }],
            state: "run",
          },
        }),
  };
  const connectors: IAutoMovieBuiltConnector[] = [
    door,
    {
      id: "stair",
      kind: "stair",
      from: "hall",
      to: "gallery",
      bidirectional: true,
      route: [
        { x: 1, y: 0, z: 1 },
        { x: 3.5, y: 3, z: 1 },
      ],
      width: 1,
      clearHeight: 2.1,
      elements: [],
    },
  ];
  /*
   * The floor, made available only at second 5 when the options name its
   * space.
   */
  function timed(
    entry: IAutoMovieBuiltEnvironment["surfaces"][number],
  ): IAutoMovieBuiltEnvironment["surfaces"][number] {
    return options.laterFloor === entry.space
      ? { ...entry, surface: { ...entry.surface, availableStart: 5 } }
      : entry;
  }
  return {
    version: 1,
    id: "route",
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
      {
        id: "office",
        kind: "room",
        parent: "site",
        cells:
          options.lowDoorSide === true
            ? [box("low", 10, 11, 2), box("high", 11, 15, 3)]
            : [],
      },
      { id: "gallery", kind: "room", parent: "site", cells: [] },
      { id: "closet", kind: "room", parent: "site", cells: [] },
    ],
    boundaries: [
      {
        id: "closet-wall",
        kind: "wall",
        spaces: ["hall", "closet"],
        elements: [],
      },
    ],
    openings: [
      { id: "closet-door", kind: "door", boundary: "closet-wall", fill: null },
    ],
    connectors:
      options.reverseConnectors === true ? connectors.reverse() : connectors,
    surfaces: [
      timed(
        floor("hall", "hall-floor", HALL, column === null ? [] : [column], 0),
      ),
      timed(
        floor(
          "office",
          "office-floor",
          [
            { x: 10.2, y: 0, z: 0 },
            { x: 14, y: 0, z: 0 },
            { x: 14, y: 0, z: 6 },
            { x: 10.2, y: 0, z: 6 },
          ],
          [],
          0,
        ),
      ),
      floor("gallery", "gallery-floor", HALL, [FLIGHT], 3),
      floor(
        "closet",
        "closet-floor",
        [
          { x: 0, y: 0, z: -2 },
          { x: 4, y: 0, z: -2 },
          { x: 4, y: 0, z: -0.2 },
          { x: 0, y: 0, z: -0.2 },
        ],
        [],
        0,
      ),
    ],
    walkable: ["hall-floor", "office-floor", "gallery-floor", "closet-floor"],
  };
}

/*
 * Variations of the fixture.
 */
interface ILevelsOptions {
  /*
   * The column hole's ring, or null for no hole; the authored ring when absent.
   */
  column?: readonly IAutoMovieVector3[] | null;

  /*
   * Declare the connectors in reverse order.
   */
  reverseConnectors?: boolean;

  /*
   * The second the door opens; open throughout when absent.
   */
  doorOpensAt?: number;

  /*
   * The drive of the door's current operating state; no operation when absent.
   */
  doorDrive?: "forward" | "reverse" | "still";

  /*
   * The space whose floor becomes available only at second 5.
   */
  laterFloor?: "hall" | "office";

  /*
   * Give the office a volume 2 m high for its first metre past the door and 3
   * m high beyond.
   */
  lowDoorSide?: boolean;
}

/*
 * One level walkable floor patch.
 */
function floor(
  space: string,
  id: string,
  polygon: readonly IAutoMovieVector3[],
  holes: readonly (readonly IAutoMovieVector3[])[],
  height: number,
): IAutoMovieBuiltEnvironment["surfaces"][number] {
  return {
    space,
    surface: {
      id,
      kind: "floor",
      polygon: [...polygon],
      ...(holes.length === 0
        ? {}
        : {
            holes: holes.map(
              (hole: readonly IAutoMovieVector3[]): IAutoMovieVector3[] => [
                ...hole,
              ],
            ),
          }),
      height: { kind: "constant", value: height },
    },
  };
}

/*
 * An axis-aligned cell spanning x in [low, high], z in [-1, 7] and y in
 * [0, top].
 */
function box(
  id: string,
  low: number,
  high: number,
  top: number,
): IAutoMovieBuiltEnvironment["spaces"][number]["cells"][number] {
  return {
    id,
    planes: [
      { normal: { x: -1, y: 0, z: 0 }, offset: -low },
      { normal: { x: 1, y: 0, z: 0 }, offset: high },
      { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
      { normal: { x: 0, y: 1, z: 0 }, offset: top },
      { normal: { x: 0, y: 0, z: -1 }, offset: 1 },
      { normal: { x: 0, y: 0, z: 1 }, offset: 7 },
    ],
  };
}

/*
 * An L-shaped room whose reflex corner (2, 2) is a passage's stop, joined to a
 * yard. The room's ring starts at the given vertex index.
 */
function notched(start: number): IAutoMovieBuiltEnvironment {
  const ell: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 4, y: 0, z: 0 },
    { x: 4, y: 0, z: 2 },
    { x: 2, y: 0, z: 2 },
    { x: 2, y: 0, z: 4 },
    { x: 0, y: 0, z: 4 },
  ];
  const base: IAutoMovieBuiltEnvironment = levels();
  return {
    ...base,
    spaces: [
      { id: "site", kind: "building", parent: null, cells: [] },
      { id: "ell", kind: "room", parent: "site", cells: [] },
      { id: "yard", kind: "room", parent: "site", cells: [] },
    ],
    boundaries: [],
    openings: [],
    connectors: [
      {
        id: "gate",
        kind: "passage",
        from: "ell",
        to: "yard",
        bidirectional: true,
        route: [
          { x: 2, y: 0, z: 2 },
          { x: 6, y: 0, z: 6 },
        ],
        width: 1,
        clearHeight: 2.1,
        elements: [],
      },
    ],
    surfaces: [
      floor(
        "ell",
        "ell-floor",
        [...ell.slice(start), ...ell.slice(0, start)],
        [],
        0,
      ),
      floor(
        "yard",
        "yard-floor",
        [
          { x: 5, y: 0, z: 5 },
          { x: 8, y: 0, z: 5 },
          { x: 8, y: 0, z: 8 },
          { x: 5, y: 0, z: 8 },
        ],
        [],
        0,
      ),
    ],
    walkable: ["ell-floor", "yard-floor"],
  };
}

function expectRoute(
  result: IAutoMovieBuiltRoute.IResult,
): IAutoMovieBuiltRoute.IRoute {
  if (result.success === false)
    throw new Error(`expected a route, got ${JSON.stringify(result)}`);
  return result.value;
}

/*
 * The blockers of an unreachable refusal that reached exactly the given
 * spaces, or null for any other result.
 */
function blockersOf(
  result: IAutoMovieBuiltRoute.IResult,
  reached: readonly string[],
): IAutoMovieBuiltRoute.IBlocker[] | null {
  if (result.success !== false || result.type !== "unreachable") return null;
  if (!sameList(result.reached, reached)) return null;
  return result.blockers;
}

/*
 * A route's legs as `floor:<space>` or `<kind>:<connector>`, or the refusal
 * type.
 */
function legKinds(result: IAutoMovieBuiltRoute.IResult): string[] {
  if (result.success === false) return [result.type];
  return result.value.legs.map((leg: IAutoMovieBuiltRoute.ILeg): string =>
    leg.type === "floor"
      ? `floor:${leg.space}`
      : `${leg.kind}:${leg.connector}`,
  );
}

/*
 * Two results are routes with the same legs and the same waypoints.
 */
function sameLegs(
  a: IAutoMovieBuiltRoute.IResult,
  b: IAutoMovieBuiltRoute.IResult,
): boolean {
  return (
    a.success === true &&
    b.success === true &&
    sameList(legKinds(a), legKinds(b)) &&
    samePolyline(a.value.waypoints, b.value.waypoints)
  );
}

function samePolyline(
  a: readonly IAutoMovieVector3[],
  b: readonly IAutoMovieVector3[],
): boolean {
  return (
    a.length === b.length &&
    a.every((point: IAutoMovieVector3, index: number): boolean =>
      vclose(point, b[index]!, 1e-12),
    )
  );
}

function polylineLength(points: readonly IAutoMovieVector3[]): number {
  let length: number = 0;
  for (let index: number = 1; index < points.length; ++index)
    length += Math.hypot(
      points[index]!.x - points[index - 1]!.x,
      points[index]!.y - points[index - 1]!.y,
      points[index]!.z - points[index - 1]!.z,
    );
  return length;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return (
    a.length === b.length &&
    a.every((v: string, i: number): boolean => v === b[i])
  );
}
