import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareStandingRail } from "../vehicle-structures/declareStandingRail";
import { declareStopButton } from "../vehicle-structures/declareStopButton";
import type { IBaysRow } from "../vehicle-structures/IBaysRow";
import { declareBays } from "../vehicle-structures/declareBays";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { mirrored } from "../vehicle-structures/mirrored";
import { RAIL_CARRIAGE_BANDS } from "./RAIL_CARRIAGE_BANDS";
import { RAIL_CARRIAGE_DOORS } from "./RAIL_CARRIAGE_DOORS";
import { RAIL_CARRIAGE_SIZES } from "./RAIL_CARRIAGE_SIZES";
import { RAIL_CARRIAGE_REFERENCE } from "./RAIL_CARRIAGE_REFERENCE";
import { RAIL_CARRIAGE_UNITS } from "./RAIL_CARRIAGE_UNITS";
import type { RailCarriageDoorPair } from "./RailCarriageDoorPair";

type RailDimension = AutoMovieArchetypeRailCarriage.Dimension;
type RailBoxRow = IAutoMovieModelDeclaration.IBind<IBoxRow, RailDimension>;

const { FOOT, INCH }: typeof AutoMovieArchetypeUnits = AutoMovieArchetypeUnits;
const { coupler, doorHeight, wall, threshold, seatDepth, seatBack }:
  typeof RAIL_CARRIAGE_SIZES = RAIL_CARRIAGE_SIZES;

const DARK = { color: "#363d46" };
/** Glazing, with its authored density against the body's, which is 1. */
const GLASS = { color: "#526d7e", density: 0.4 };
const SEAT = { color: "#326878" };
const STEEL = { color: "#bfc8ce", surface: "steel" } as const;
const ENDS = [-1, 1] as const;
const UP = { x: 0, y: 1, z: 0 };

const HALF: number = 0.5 * RAIL_CARRIAGE_REFERENCE.width;
const FLOOR: number = RAIL_CARRIAGE_REFERENCE.floor;
const FLOOR_THICKNESS: number = 0.18;
const CEILING_HEIGHT: number = 86 * INCH;
const CEILING: number = FLOOR + CEILING_HEIGHT;
const ROOF_HEIGHT: number = 130 * INCH - CEILING;
const LENGTH: number = 75 * FOOT;
const END: number = 0.5 * LENGTH - coupler;
const BODY_LENGTH: number = 2 * END;
const SILL_HEIGHT: number = 0.96;
const LINTEL_HEIGHT: number = 0.12;
const DOOR_LOWER_HEIGHT: number = 1.04;
const DOOR_CAP_HEIGHT: number = 0.15;
const DOOR_GLASS_HEIGHT: number =
  doorHeight - DOOR_LOWER_HEIGHT - DOOR_CAP_HEIGHT;
const HEADER_HEIGHT: number = CEILING_HEIGHT - doorHeight;

/** Between the middles of two neighbouring doorways. */
const PITCH: number = 25 * FOOT;

/** One door leaf's width, half a doorway. */
const LEAF: number = 27 * INCH;
const SEAT_WIDTH: number = 22 * INCH;

/** Half the aisle between the seats and the gangway at each end. */
const AISLE: number = HALF - wall - 2 * SEAT_WIDTH;

/** A doorway's width, two leaves. */
const DOORWAY: number = 2 * LEAF;

/** The grab pole in Access Board §1192.57(c)'s range of rail diameters. */
const POLE: number = 1.375 * INCH;

const SIDES = [
  { side: "far", sign: -1, doors: RAIL_CARRIAGE_DOORS.far },
  { side: "platform", sign: 1, doors: RAIL_CARRIAGE_DOORS.platform },
] as const;

/** A rapid-transit middle car with three door pairs on each side. */
export function createRailCarriageArchetype(
  params: AutoMovieArchetypeRailCarriage.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRailCarriage.Affordance,
  RailDimension
> {
  const { parts, connections } = declareBoxes<RailDimension>([
    ...shell(),
    ...SIDES.flatMap(({ side, sign, doors }) => flank(side, sign, doors)),
    ...running(),
    ...seats(),
  ]);
  const runs = bays().map(declareBays);
  const standing =
    params.standingFittings === undefined
      ? undefined
      : declareStandingRail({
          x: AISLE,
          start: -4.5,
          end: 4.5,
          height: FLOOR + 1.9,
          ceiling: CEILING,
          radius: 0.5 * POLE,
          straps: params.standingFittings.straps,
        });
  // The stop button faces the aisle from the pole inside the principal doorway.
  const button =
    params.standingFittings === undefined
      ? undefined
      : declareStopButton({
          part: "grab-rail-1-1",
          radius: 0.5 * POLE,
          out: -1,
        });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "railCarriage",
    name: "metro carriage",
    draw: {
      family: "railCarriage",
      units: RAIL_CARRIAGE_UNITS,
      seed,
      fixed: { seatHeight: params.seatHeight },
      bands: RAIL_CARRIAGE_BANDS,
    },
    parts: [
      ...parts,
      ...runs.flatMap((run) => run.parts),
      ...declareBars(bars()),
      ...(standing?.parts ?? []),
      ...(button?.parts ?? []),
    ],
    connections: [
      ...connections,
      ...runs.flatMap((run) => run.connections),
      ...(standing?.connections ?? []),
      ...(button?.connections ?? []),
    ],
    repeats: [
      ...runs.map((run) => run.repeat),
      ...(standing?.repeats ?? []),
    ],
    joints: [...(button?.joints ?? []), ...SIDES.flatMap(({ doors }) =>
      doors.flatMap(
        ([leader, follower]: RailCarriageDoorPair): IAutoMovieModelJoint<AutoMovieArchetypeRailCarriage.Affordance>[] =>
          (
            [
              [leader, 1],
              [follower, -1],
            ] as const
          ).map(([leaf, along]) => ({
            id: leaf,
            kind: "slider",
            at: {
              part: `${leaf}-lower`,
              align: { y: "min" },
              facing: { out: UP, along: { x: 0, y: 0, z: along } },
            },
            carries: [`${leaf}-lower`, `${leaf}-glass`, `${leaf}-cap`],
            rides: null,
            travel: LEAF,
            ...(along === 1
              ? {}
              : { follows: { type: "ratio", id: leader, ratio: 1 } }),
          })),
      ),
    )],
    sites: touching([
      ...(standing?.sites ?? []),
      {
        // The aisle seat of the far side's first row behind the middle doors.
        id: "seat",
        kind: "seat",
        at: {
          part: "seat-pad-front-0--1",
          align: { x: "max", y: "max", z: "max" },
          offset: { x: -0.5 * SEAT_WIDTH },
        },
        width: SEAT_WIDTH,
        depth: seatDepth,
        back: seatBack,
      },
      {
        id: "grabRail",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "grab-rail-1-1",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: UP },
        },
        grip: "power",
        aperture: POLE,
        length: CEILING_HEIGHT,
      },
      {
        id: "threshold",
        kind: "surface",
        at: { part: "floor-edge-platform", align: { y: "max" } },
        width: threshold,
        depth: DOORWAY,
      },
      {
        id: "doorway",
        kind: "aperture",
        at: {
          part: "floor-edge-platform",
          align: { x: "max", y: "max" },
          facing: { out: UP, along: { x: 0, y: 0, z: -1 } },
        },
        width: DOORWAY,
        height: doorHeight,
      },
      {
        id: "aisle",
        kind: "surface",
        at: { part: "cabin-floor", align: { y: "max" } },
        width: 2 * AISLE,
        depth: 2 * END - 0.12,
      },
    ]),
    physics: {
      mass: 65_000 * AutoMovieArchetypeUnits.POUND,
      material: "steel",
    },
  };
}

/** The floor, the roof and the end walls either side of each gangway. */
function shell(): IBoxRow[] {
  return [
    {
      id: "cabin-floor",
      size: [
        RAIL_CARRIAGE_REFERENCE.width - 2 * threshold,
        FLOOR_THICKNESS,
        BODY_LENGTH,
      ],
      on: { part: null, offset: { y: FLOOR } },
      by: { y: "max" },
      ...DARK,
    },
    {
      id: "roof",
      size: [RAIL_CARRIAGE_REFERENCE.width, ROOF_HEIGHT, BODY_LENGTH],
      on: {
        part: "cabin-floor",
        align: { y: "max" },
        offset: { y: CEILING_HEIGHT },
      },
      by: { y: "min" },
      ...STEEL,
    },
    ...ENDS.flatMap((end) =>
      ENDS.map(
        (side): IBoxRow => ({
          id: `end-wall-${end}-${side}`,
          size: [HALF - AISLE, CEILING_HEIGHT, 0.06],
          on: {
            part: "cabin-floor",
            align: { y: "max", z: end > 0 ? "max" : "min" },
            offset: { x: side * HALF },
          },
          by: {
            x: side > 0 ? "max" : "min",
            y: "min",
            z: end > 0 ? "max" : "min",
          },
          ...STEEL,
        }),
      ),
    ),
  ];
}

/** The stretches of a side's wall between its doorways. */
const RUNS = [
  [-END, -PITCH - LEAF],
  [-PITCH + LEAF, -LEAF],
  [LEAF, PITCH - LEAF],
  [PITCH + LEAF, END],
] as const;

/** The window bays of every stretch of the walls, in steps of at most 1.5 m. */
function bays(): IBaysRow[] {
  const inner: number = HALF - wall;
  const bottom: number = FLOOR + 0.96;
  const top: number = FLOOR + doorHeight - 0.12;
  return SIDES.flatMap(({ side, sign }) =>
    RUNS.map(
      ([start, stop], run: number): IBaysRow => ({
        id: `window-${side}-${run}`,
        x: mirrored(sign, inner, HALF),
        y: [bottom, top],
        z: [start, stop],
        most: 1.5,
        post: 0.1,
        frame: STEEL,
        glass: GLASS,
      }),
    ),
  );
}

/** One side: its floor edge and header, and the walls between its doorways. */
function flank(
  side: string,
  sign: -1 | 1,
  doors: readonly RailCarriageDoorPair[],
): IBoxRow[] {
  const outer = sign > 0 ? "max" : "min";
  const inner = sign > 0 ? "min" : "max";
  return [
    {
      id: `floor-edge-${side}`,
      size: [threshold, FLOOR_THICKNESS, BODY_LENGTH],
      on: { part: "cabin-floor", align: { x: outer, y: "max" } },
      by: { x: inner, y: "max" },
      ...STEEL,
    },
    {
      id: `header-${side}`,
      size: [wall, HEADER_HEIGHT, BODY_LENGTH],
      on: { part: "roof", align: { x: outer, y: "min" } },
      by: { x: outer, y: "max" },
      ...STEEL,
    },
    ...RUNS.flatMap(([start, stop], run: number): IBoxRow[] => {
      const bay: string = `${side}-${run}`;
      const span: number = stop - start;
      return [
        {
          id: `sill-${bay}`,
          size: [wall, SILL_HEIGHT, span],
          on: {
            part: `floor-edge-${side}`,
            align: { x: outer, y: "max" },
            offset: { z: start },
          },
          by: { x: outer, y: "min", z: "min" },
          ...STEEL,
        },
        {
          id: `lintel-${bay}`,
          size: [wall, LINTEL_HEIGHT, span],
          on: {
            part: `header-${side}`,
            align: { x: outer, y: "min" },
            offset: { z: start },
          },
          by: { x: outer, y: "max", z: "min" },
          ...STEEL,
        },
      ];
    }),
    // The leaves slide between the skin and a liner inside it.
    ...doors.flatMap(([leader, follower], index: number) => {
      const station: number = (index - 1) * PITCH;
      return (
        [
          [leader, station, station + LEAF],
          [follower, station - LEAF, station - 2 * LEAF],
        ] as const
      ).flatMap(([leaf, aft, pocket]): IBoxRow[] => [
        {
          id: `${leaf}-lower`,
          size: [0.03, DOOR_LOWER_HEIGHT, LEAF],
          on: {
            part: `floor-edge-${side}`,
            align: { x: outer, y: "max" },
            offset: { x: -0.06 * sign, z: aft },
          },
          by: { x: outer, y: "min", z: "min" },
          ...STEEL,
        },
        {
          id: `${leaf}-glass`,
          size: [0.03, DOOR_GLASS_HEIGHT, LEAF],
          on: { part: `${leaf}-lower`, align: { y: "max" } },
          by: { y: "min" },
          ...GLASS,
        },
        {
          id: `${leaf}-cap`,
          size: [0.03, DOOR_CAP_HEIGHT, LEAF],
          on: { part: `${leaf}-glass`, align: { y: "max" } },
          by: { y: "min" },
          ...STEEL,
        },
        {
          id: `${leaf}-liner`,
          size: [0.025, DOOR_LOWER_HEIGHT, LEAF],
          on: {
            part: `floor-edge-${side}`,
            align: { x: outer, y: "max" },
            offset: { x: -0.1125 * sign, z: pocket },
          },
          by: { x: outer, y: "min", z: "min" },
          ...STEEL,
        },
      ]);
    }),
  ];
}

const GAUGE: number = 56.5 * INCH;

/** A truck's station from the middle and its axles' half wheelbase. */
const BOGIE: number = 26 * FOOT;
const AXLE: number = 45 * INCH;

/** Authored truck frame: its underside above the rail and its height, metres. */
const TRUCK = { foot: 0.465, height: 0.23 } as const;

/** The coupler, truck frame and bolster at each end. */
function running(): IBoxRow[] {
  return ENDS.flatMap((end): IBoxRow[] => {
    const bogie: number = end * BOGIE;
    return [
      {
        id: `coupler-${end}`,
        size: [0.36, 0.18, coupler],
        on: { part: null, offset: { y: 0.64, z: end * END } },
        by: { y: "min", z: end > 0 ? "min" : "max" },
        ...DARK,
      },
      {
        id: `truck-${end}`,
        size: [GAUGE, TRUCK.height, 2.6],
        on: { part: null, offset: { y: TRUCK.foot, z: bogie } },
        by: { y: "min" },
        ...DARK,
      },
      {
        id: `bolster-${end}`,
        size: [
          GAUGE,
          FLOOR - FLOOR_THICKNESS - TRUCK.foot - TRUCK.height,
          0.44,
        ],
        on: { part: `truck-${end}`, align: { y: "max" } },
        by: { y: "min" },
        ...DARK,
      },
    ];
  });
}

/** Six rows either side of the aisle in the two bays behind the doors. */
function seats(): RailBoxRow[] {
  const padThickness: number = 0.07;
  const baseHeight: IAutoMovieModelDeclaration.IArithmetic<RailDimension> = {
    operator: "-",
    left: { dimension: "seatHeight" },
    right: padThickness,
  };
  const width: number = 2 * SEAT_WIDTH;
  const pitch: number = 32 * INCH;
  const inset: number = DOORWAY + 0.11;
  return (
    [
      ["rear", -PITCH],
      ["front", 0],
    ] as const
  ).flatMap(([bay, station]) =>
    [0, 1, 2, 3, 4, 5].flatMap((row: number) =>
      ENDS.flatMap((side): RailBoxRow[] => {
        const key: string = `${bay}-${row}-${side}`;
        const back: number = station + inset + row * pitch;
        const sideName: string = side > 0 ? "platform" : "far";
        const outer = side > 0 ? "max" : "min";
        return [
          {
            id: `seat-base-${key}`,
            size: [width, baseHeight, seatDepth],
            on: {
              part: `floor-edge-${sideName}`,
              align: { x: outer, y: "max" },
              offset: { x: -side * wall, z: back },
            },
            by: { x: outer, y: "min", z: "min" },
            ...DARK,
          },
          {
            id: `seat-pad-${key}`,
            size: [width, padThickness, seatDepth],
            on: { part: `seat-base-${key}`, align: { y: "max" } },
            by: { y: "min" },
            ...SEAT,
          },
          {
            id: `seat-back-${key}`,
            size: [width, seatBack, 0.08],
            on: {
              part: `seat-pad-${key}`,
              align: { y: "max", z: "min" },
            },
            by: { y: "min", z: "max" },
            ...SEAT,
          },
        ];
      }),
    ),
  );
}

/** The wheelsets and the grab poles just inside each doorway. */
function bars(): IBarRow[] {
  // §II.C.5 permits 30-inch wheels and a 7 ft 6 in truck wheelbase.
  const radius: number = 15 * INCH;
  const rail: number = 0.5 * GAUGE;
  // A pole stands 0.47 m in from the side, a leaf and 0.16 m past its doorway.
  const reach: number = LEAF + 0.16;
  return [
    ...ENDS.flatMap((end) =>
      ENDS.flatMap((axle): IBarRow[] => {
        const z: number = end * BOGIE + axle * AXLE;
        return [
          {
            id: `axle-${end}-${axle}`,
            radius: 0.07,
            from: { part: null, offset: { x: -rail, y: radius, z } },
            to: { part: null, offset: { x: rail, y: radius, z } },
            ...DARK,
          },
          ...ENDS.map((side): IBarRow => {
            const endAlign = side > 0 ? "max" : "min";
            return {
              id: `wheel-${end}-${axle}-${side}`,
              radius,
              from: {
                part: `axle-${end}-${axle}`,
                align: { y: endAlign },
                axes: "model",
                offset: { x: -0.065 },
              },
              to: {
                part: `axle-${end}-${axle}`,
                align: { y: endAlign },
                axes: "model",
                offset: { x: 0.065 },
              },
              ...DARK,
            };
          }),
        ];
      }),
    ),
    ...[-1, 0, 1].flatMap((door: number) =>
      ENDS.map((side): IBarRow => {
        const sideName: string = side > 0 ? "platform" : "far";
        const outer = side > 0 ? "max" : "min";
        const at = {
          x: -0.47 * side,
          z: door * PITCH + reach,
        };
        return {
          id: `grab-rail-${door + 1}-${side}`,
          radius: 0.5 * POLE,
          from: {
            part: `floor-edge-${sideName}`,
            align: { x: outer, y: "max" },
            offset: at,
          },
          to: {
            part: "roof",
            align: { x: outer, y: "min" },
            offset: at,
          },
          ...STEEL,
        };
      }),
    ),
  ];
}
