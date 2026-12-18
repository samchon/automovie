import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IBaysRow } from "../vehicle-structures/IBaysRow";
import { declareBays } from "../vehicle-structures/declareBays";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { mirrored } from "../vehicle-structures/mirrored";
import { RAIL_CARRIAGE_BANDS } from "./RAIL_CARRIAGE_BANDS";
import { RAIL_CARRIAGE_DOORS } from "./RAIL_CARRIAGE_DOORS";
import { RAIL_CARRIAGE_ESTIMATES } from "./RAIL_CARRIAGE_ESTIMATES";
import { RAIL_CARRIAGE_REFERENCE } from "./RAIL_CARRIAGE_REFERENCE";
import { RAIL_CARRIAGE_UNITS } from "./RAIL_CARRIAGE_UNITS";
import type { RailCarriageDoorPair } from "./RailCarriageDoorPair";

const { FOOT, INCH }: typeof AutoMovieArchetypeUnits = AutoMovieArchetypeUnits;
const { coupler, doorHeight, wall, threshold, seatDepth, seatBack }:
  typeof RAIL_CARRIAGE_ESTIMATES = RAIL_CARRIAGE_ESTIMATES;

const DARK = { color: "#363d46" };
const GLASS = { color: "#526d7e", density: 0.4 };
const SEAT = { color: "#326878" };
const STEEL = { color: "#bfc8ce", surface: "steel" } as const;
const ENDS = [-1, 1] as const;
const UP = { x: 0, y: 1, z: 0 };

const HALF: number = RAIL_CARRIAGE_REFERENCE.width / 2;
const FLOOR: number = RAIL_CARRIAGE_REFERENCE.floor;
const FLOOR_THICKNESS: number = 0.18;
const CEILING_HEIGHT: number = 86 * INCH;
const CEILING: number = FLOOR + CEILING_HEIGHT;
const ROOF_HEIGHT: number = 130 * INCH - CEILING;
const LENGTH: number = 75 * FOOT;
const END: number = LENGTH / 2 - coupler;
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

/** The grab pole in Access Board §1192.57(c)'s range of rail diameters. */
const POLE: number = 1.375 * INCH;

const SIDES = [
  { side: "far", sign: -1, doors: RAIL_CARRIAGE_DOORS.far },
  { side: "platform", sign: 1, doors: RAIL_CARRIAGE_DOORS.platform },
] as const;

/** A rapid-transit middle car with three door pairs on each side. */
export function createRailCarriageArchetype(
  params: AutoMovieArchetypeRailCarriage.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRailCarriage.Affordance,
  AutoMovieArchetypeRailCarriage.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRailCarriage.Dimension
  >({
    family: "railCarriage",
    units: RAIL_CARRIAGE_UNITS,
    seed,
    fixed: {
      seatHeight: params.seatHeight ?? (seed === undefined ? 0.45 : undefined),
    },
    bands: RAIL_CARRIAGE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRailCarriage(dimensions.value, params.id ?? "railCarriage"),
  );
}

function declareRailCarriage(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeRailCarriage.Dimension
  >,
  id: string,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRailCarriage.Affordance,
  AutoMovieArchetypeRailCarriage.Dimension
> {
  const { seatHeight } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeRailCarriage.Dimension, number>
  >;
  const { parts, connections } = declareBoxes([
    ...shell(),
    ...SIDES.flatMap(({ side, sign, doors }) => flank(side, sign, doors)),
    ...running(),
    ...seats(seatHeight),
  ]);
  const runs = bays().map(declareBays);
  return {
    id,
    name: "metro carriage",
    dimensions,
    parts: [
      ...parts,
      ...runs.flatMap((run) => run.parts),
      ...declareBars(bars()),
    ],
    connections: [...connections, ...runs.flatMap((run) => run.connections)],
    repeats: runs.map((run) => run.repeat),
    joints: SIDES.flatMap(({ doors }) =>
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
    ),
    sites: [
      {
        // The aisle seat of the far side's first row behind the middle doors.
        id: "seat",
        kind: "seat",
        at: {
          part: "seat-pad-front-0--1",
          align: { x: "max", y: "max", z: "max" },
          offset: { x: -SEAT_WIDTH / 2 },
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
        length: CEILING - FLOOR,
      },
      {
        id: "threshold",
        kind: "surface",
        at: { part: "floor-edge-platform", align: { y: "max" } },
        width: threshold,
        depth: 2 * LEAF,
      },
      {
        id: "doorway",
        kind: "aperture",
        at: {
          part: "floor-edge-platform",
          align: { x: "max", y: "max" },
          facing: { out: UP, along: { x: 0, y: 0, z: -1 } },
        },
        width: 2 * LEAF,
        height: doorHeight,
      },
      {
        id: "aisle",
        kind: "surface",
        at: { part: "cabin-floor", align: { y: "max" } },
        width: 2 * AISLE,
        depth: 2 * (END - 0.06),
      },
    ],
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
      size: [RAIL_CARRIAGE_REFERENCE.width - 2 * threshold, FLOOR_THICKNESS, BODY_LENGTH],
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
  const top: number = FLOOR + doorHeight;
  return SIDES.flatMap(({ side, sign }) =>
    RUNS.map(
      ([start, stop], run: number): IBaysRow => ({
        id: `window-${side}-${run}`,
        x: mirrored(sign, HALF - wall, HALF),
        y: [FLOOR + 0.96, top - 0.12],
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
            offset: { x: -sign * 0.06, z: aft },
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
            offset: { x: -sign * 0.1125, z: pocket },
          },
          by: { x: outer, y: "min", z: "min" },
          ...STEEL,
        },
      ]);
    }),
  ];
}

const GAUGE: number = 56.5 * INCH;

/** The coupler, truck frame and bolster at each end. */
function running(): IBoxRow[] {
  return ENDS.flatMap((end): IBoxRow[] => {
    const bogie: number = end * 26 * FOOT;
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
        size: [GAUGE, 0.23, 2.6],
        on: { part: null, offset: { y: 0.465, z: bogie } },
        by: { y: "min" },
        ...DARK,
      },
      {
        id: `bolster-${end}`,
        size: [GAUGE, FLOOR - FLOOR_THICKNESS - 0.695, 0.44],
        on: { part: `truck-${end}`, align: { y: "max" } },
        by: { y: "min" },
        ...DARK,
      },
    ];
  });
}

/** Six rows either side of the aisle in the two bays behind the doors. */
function seats(height: number): IBoxRow[] {
  const padThickness: number = 0.07;
  const baseHeight: number = height - padThickness;
  const width: number = 2 * SEAT_WIDTH;
  return (
    [
      ["rear", -PITCH],
      ["front", 0],
    ] as const
  ).flatMap(([bay, station]) =>
    [0, 1, 2, 3, 4, 5].flatMap((row: number) =>
      ENDS.flatMap((side): IBoxRow[] => {
        const key: string = `${bay}-${row}-${side}`;
        const back: number = station + 2 * LEAF + 0.11 + row * 32 * INCH;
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
  return [
    ...ENDS.flatMap((end) =>
      ENDS.flatMap((axle): IBarRow[] => {
        const z: number = end * 26 * FOOT + axle * 45 * INCH;
        return [
          {
            id: `axle-${end}-${axle}`,
            radius: 0.07,
            from: { part: null, offset: { x: -GAUGE / 2, y: radius, z } },
            to: { part: null, offset: { x: GAUGE / 2, y: radius, z } },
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
        const at = { x: -side * 0.47, z: door * PITCH + LEAF + 0.16 };
        return {
          id: `grab-rail-${door + 1}-${side}`,
          radius: POLE / 2,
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
