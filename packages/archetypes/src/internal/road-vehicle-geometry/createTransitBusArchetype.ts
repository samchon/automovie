import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { combine } from "../model-laws/combine";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IBaysRow } from "../vehicle-structures/IBaysRow";
import { declareBays } from "../vehicle-structures/declareBays";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { mirrored } from "../vehicle-structures/mirrored";
import { TRANSIT_BUS } from "./TRANSIT_BUS";
import { TRANSIT_BUS_AISLE_BAND } from "./TRANSIT_BUS_AISLE_BAND";

const BODY = { color: "#bfcccf" };
const DARK = { color: "#2d343a" };
const GLASS = { color: "#48616d", density: 0.4 };
const SEAT = { color: "#306f80" };
const SIDES = [-1, 1] as const;
const UP = { x: 0, y: 1, z: 0 };

/** The two curbside doorways and which way along the bus each pole stands. */
const DOORS = [
  { door: "front", z: 5.05, pole: -1 },
  { door: "rear", z: -1.35, pole: 1 },
] as const;

/** Front edges of the street side's and the curb side's seat rows. */
const ROWS = {
  street: [-2.42, -1.57, -0.72, 0.13, 0.98, 1.83, 2.68],
  curb: [-2.42, 0.98, 1.83, 2.68],
} as const;

/** A low-floor city bus with two curbside doorways and its seats. */
export function createTransitBusArchetype(
  params: AutoMovieArchetypeTransitBus.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTransitBus.Affordance,
  AutoMovieArchetypeTransitBus.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeTransitBus.Dimension
  >({
    family: "transitBus",
    units: { aisleWidth: "m" },
    seed,
    fixed: seed === undefined ? { aisleWidth: 0.59 } : {},
    bands: { aisleWidth: TRANSIT_BUS_AISLE_BAND },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareTransitBus(dimensions.value, params.id ?? "transitBus"),
  );
}

function declareTransitBus(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeTransitBus.Dimension>,
  id: string,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTransitBus.Affordance,
  AutoMovieArchetypeTransitBus.Dimension
> {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const { aisleWidth } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeTransitBus.Dimension, number>
  >;
  const { parts, connections } = declareBoxes([
    ...shell(),
    ...streetWall(),
    ...curbWall(),
    ...housings(),
    ...doors(),
    ...seats(aisleWidth),
  ]);
  const runs = bays().map(declareBays);
  const doorway: number = combine([2, bus.leaf]);
  return {
    id,
    name: "low-floor transit bus",
    dimensions,
    parts: [
      ...parts,
      ...runs.flatMap((run) => run.parts),
      ...declareBars(bars()),
    ],
    connections: [...connections, ...runs.flatMap((run) => run.connections)],
    repeats: runs.map((run) => run.repeat),
    joints: DOORS.flatMap(
      ({
        door,
      }): IAutoMovieModelJoint<AutoMovieArchetypeTransitBus.Affordance>[] =>
        (
          [
            { leaf: `${door}Door`, sign: 1 },
            { leaf: `${door}DoorFollower`, sign: -1 },
          ] as const
        ).map(({ leaf, sign }) => ({
          id: leaf,
          kind: "slider",
          at: {
            part: `${leaf}-panel`,
            align: { y: "min" },
            facing: { out: UP, along: { x: 0, y: 0, z: sign } },
          },
          carries: [`${leaf}-panel`, `${leaf}-window`, `${leaf}-cap`],
          rides: null,
          travel: bus.leaf,
          ...(sign === 1
            ? {}
            : { follows: { type: "ratio", id: `${door}Door`, ratio: 1 } }),
        })),
    ),
    sites: [
      ...DOORS.flatMap(
        ({
          door,
          z,
        }): IAutoMovieModelSite<AutoMovieArchetypeTransitBus.Affordance>[] => [
          {
            id: `${door}Doorway`,
            kind: "aperture",
            at: {
              part: "deck",
              align: { y: "max" },
              offset: { x: -bus.half, z },
              facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
            },
            width: doorway,
            height: bus.doorHeight,
          },
          {
            id: `${door}Threshold`,
            kind: "surface",
            at: {
              part: "deck",
              align: { y: "max" },
              offset: { x: combine([-1, bus.half], [1, 0.195]), z },
            },
            width: 0.39,
            depth: doorway,
          },
          {
            id: `${door}GrabRail`,
            kind: "bar",
            symmetry: "round",
            at: {
              part: `${door}GrabRail-pole`,
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: UP },
            },
            grip: "power",
            aperture: bus.pole,
            length: combine([1, bus.ceiling], [-1, bus.floor]),
          },
        ],
      ),
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "street-0.98-cushion--1",
          align: { y: "max", z: "max" },
        },
        width: bus.seat.width,
        depth: bus.seat.depth,
        back: bus.seat.back,
      },
      {
        id: "aisle",
        kind: "surface",
        at: { part: "deck", align: { y: "max" } },
        width: aisleWidth,
        depth: combine([2, bus.end], [-2, 0.07]),
      },
    ],
    physics: { mass: bus.mass, material: "steel" },
  };
}

/** The stations either side of each axle where its wheel arch opens. */
function arches(): Readonly<{
  rearAft: number;
  rearFore: number;
  frontAft: number;
  frontFore: number;
}> {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  return {
    rearAft: combine([1, bus.rear], [-1, bus.arch]),
    rearFore: combine([1, bus.rear], [1, bus.arch]),
    frontAft: combine([1, bus.front], [-1, bus.arch]),
    frontFore: combine([1, bus.front], [1, bus.arch]),
  };
}

/** The wall above the doorways' height, the length of the bus. */
function header(): readonly [number, number, number] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  return [
    bus.wall,
    combine([1, bus.ceiling], [-1, bus.floor], [-1, bus.doorHeight]),
    combine([2, bus.end]),
  ];
}

/** The floor, the roof, the two ends, the bumpers and the lamps. */
function shell(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const { rearAft, rearFore, frontAft, frontFore } = arches();
  const fullWidth: number = combine([2, bus.half]);
  const fullLength: number = combine([2, bus.end]);
  const deckWidth: number = combine([2, bus.half], [-2, bus.well]);
  const cabinHeight: number = combine([1, bus.ceiling], [-1, bus.floor]);
  const roofThickness: number = 0.27;
  return [
    {
      id: "deck",
      size: [deckWidth, bus.deck, fullLength],
      on: { part: null, offset: { y: bus.floor } },
      by: { y: "max" },
      ...DARK,
    },
    // The outer strips leave a gap for each tyre.
    ...(
      [
        ["aft", -bus.end, rearAft],
        ["mid", rearFore, frontAft],
        ["fore", frontFore, bus.end],
      ] as const
    ).flatMap(([run, start, stop]) =>
      SIDES.map(
        (side): IBoxRow => ({
          id: `deck-edge-${run}-${side}`,
          size: [bus.well, bus.deck, combine([1, stop], [-1, start])],
          on: {
            part: "deck",
            align: { x: side > 0 ? "max" : "min", y: "max" },
            offset: { z: start },
          },
          by: { x: side > 0 ? "min" : "max", y: "max", z: "min" },
          ...DARK,
        }),
      ),
    ),
    {
      id: "roof",
      size: [fullWidth, roofThickness, fullLength],
      on: { part: "deck", align: { y: "max" }, offset: { y: cabinHeight } },
      by: { y: "min" },
      ...BODY,
    },
    {
      id: "air-conditioning",
      size: [
        1.65,
        combine([1, bus.roof], [-1, bus.ceiling], [-1, roofThickness]),
        2.6,
      ],
      on: { part: "roof", align: { y: "max" }, offset: { z: -2.95 } },
      by: { y: "min", z: "min" },
      ...BODY,
    },
    ...SIDES.flatMap((end): IBoxRow[] => {
      const endAlign = end > 0 ? "max" : "min";
      return [
        {
          id: `end-lower-${end}`,
          size: [fullWidth, 1.02, 0.07],
          on: { part: "deck", align: { y: "max", z: endAlign } },
          by: { y: "min", z: endAlign },
          ...BODY,
        },
        {
          id: `end-window-${end}`,
          size: [fullWidth, combine([1, cabinHeight], [-1, 1.02]), 0.07],
          on: { part: `end-lower-${end}`, align: { y: "max" } },
          by: { y: "min" },
          ...GLASS,
        },
        {
          id: `bumper-${end}`,
          size: [fullWidth, 0.25, bus.bumper],
          on: {
            part: "deck",
            align: { y: "max", z: endAlign },
            offset: { y: -0.025 },
          },
          by: { y: "min", z: end > 0 ? "min" : "max" },
          ...DARK,
        },
        ...SIDES.map(
          (side): IBoxRow => ({
            id: `lamp-${end}-${side}`,
            size: [0.32, 0.15, 0.035],
            on: {
              part: `end-lower-${end}`,
              align: { x: side > 0 ? "max" : "min", y: "min", z: endAlign },
              offset: { x: combine([-0.17, side]), y: 0.295 },
            },
            by: { x: side > 0 ? "max" : "min", y: "min" },
            color: end === 1 ? "#e4e4df" : "#a53f39",
          }),
        ),
      ];
    }),
  ];
}

function streetWall(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const { rearAft, rearFore, frontAft, frontFore } = arches();
  return [
    {
      id: "street-header",
      size: header(),
      on: { part: "roof", align: { x: "max", y: "min" } },
      by: { x: "max", y: "max" },
      ...BODY,
    },
    sill(1, "street-sill-before-rear", -bus.end, rearAft),
    arch(1, "street-arch-rear", bus.rear),
    sill(1, "street-sill-before-front", rearFore, frontAft),
    arch(1, "street-arch-front", bus.front),
    sill(1, "street-sill-end", frontFore, bus.end),
  ];
}

/** The curb side, open at the two doorways. */
function curbWall(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const { rearAft, rearFore, frontAft, frontFore } = arches();
  const [entry, exit] = DOORS;
  const exitAft: number = combine([1, exit.z], [-1, bus.leaf]);
  const exitFore: number = combine([1, exit.z], [1, bus.leaf]);
  const entryAft: number = combine([1, entry.z], [-1, bus.leaf]);
  const entryFore: number = combine([1, entry.z], [1, bus.leaf]);
  return [
    sill(-1, "curb-rear-sill-before-rear", -bus.end, rearAft),
    arch(-1, "curb-rear-arch-rear", bus.rear),
    sill(-1, "curb-rear-sill-end", rearFore, exitAft),
    sill(-1, "curb-middle-sill-before-front", exitFore, frontAft),
    arch(-1, "curb-middle-arch-front", bus.front),
    sill(-1, "curb-middle-sill-end", frontFore, entryAft),
    sill(-1, "curb-front-sill-end", entryFore, bus.end),
    {
      id: "curb-header",
      size: header(),
      on: { part: "roof", align: { x: "min", y: "min" } },
      by: { x: "min", y: "max" },
      ...BODY,
    },
  ];
}

/** The runs of window bays, each in equal steps of at most 1.45 m. */
function bays(): IBaysRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const [entry, exit] = DOORS;
  const inner: number = combine([1, bus.half], [-1, bus.wall]);
  const bottom: number = combine([1, bus.floor], [1, 0.93]);
  const top: number = combine([1, bus.floor], [1, bus.doorHeight]);
  const run = (
    side: -1 | 1,
    id: string,
    start: number,
    stop: number,
  ): IBaysRow => ({
    id,
    x: mirrored(side, inner, bus.half),
    y: [bottom, top],
    z: [start, stop],
    most: 1.45,
    post: 0.07,
    frame: BODY,
    glass: GLASS,
  });
  return [
    run(1, "street", -bus.end, bus.end),
    run(-1, "curb-rear", -bus.end, combine([1, exit.z], [-1, bus.leaf])),
    run(
      -1,
      "curb-middle",
      combine([1, exit.z], [1, bus.leaf]),
      combine([1, entry.z], [-1, bus.leaf]),
    ),
    run(-1, "curb-front", combine([1, entry.z], [1, bus.leaf]), bus.end),
  ];
}

function sill(
  side: -1 | 1,
  id: string,
  start: number,
  stop: number,
): IBoxRow {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const outer = side > 0 ? "max" : "min";
  return {
    id,
    size: [
      bus.wall,
      combine([1, bus.floor], [1, 0.93], [-1, bus.skirt]),
      combine([1, stop], [-1, start]),
    ],
    on: {
      part: "deck",
      align: { y: "max" },
      offset: { x: combine([side, bus.half]), y: 0.93, z: start },
    },
    by: { x: outer, y: "max", z: "min" },
    ...BODY,
  };
}

function arch(side: -1 | 1, id: string, axle: number): IBoxRow {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const outer = side > 0 ? "max" : "min";
  return {
    id,
    size: [
      bus.wall,
      combine([1, bus.floor], [1, 0.93], [-1, bus.archTop]),
      combine([2, bus.arch]),
    ],
    on: {
      part: "deck",
      align: { y: "max" },
      offset: { x: combine([side, bus.half]), y: 0.93, z: axle },
    },
    by: { x: outer, y: "max" },
    ...BODY,
  };
}

/** The sheet that closes each wheel arch above the deck. */
function housings(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const sheet: number = 0.04;
  const housingWidth: number = combine([1, bus.well], [-1, bus.wall]);
  const endWidth: number = combine([1, housingWidth], [-1, sheet]);
  const wallHeight: number = combine(
    [1, bus.archTop],
    [-1, sheet],
    [-1, bus.floor],
  );
  const span: number = combine([2, bus.arch]);
  return (["front", "rear"] as const).flatMap((axle) =>
    SIDES.flatMap((side): IBoxRow[] => {
      const id: string = `wheel-housing-${axle}-${side}`;
      const outer = side > 0 ? "max" : "min";
      const inner = side > 0 ? "min" : "max";
      return [
        {
          id: `${id}-inner`,
          size: [sheet, wallHeight, span],
          on: {
            part: "deck",
            align: { x: outer, y: "max" },
            offset: { z: bus[axle] },
          },
          by: { x: inner, y: "min" },
          ...DARK,
        },
        {
          id: `${id}-cover`,
          size: [housingWidth, sheet, span],
          on: { part: `${id}-inner`, align: { x: inner, y: "max" } },
          by: { x: inner, y: "min" },
          ...DARK,
        },
        {
          id: `${id}-end--1`,
          size: [endWidth, wallHeight, sheet],
          on: { part: `${id}-inner`, align: { x: outer, y: "min", z: "min" } },
          by: { x: inner, y: "min", z: "min" },
          ...DARK,
        },
        {
          id: `${id}-end-1`,
          size: [endWidth, wallHeight, sheet],
          on: { part: `${id}-inner`, align: { x: outer, y: "min", z: "max" } },
          by: { x: inner, y: "min", z: "max" },
          ...DARK,
        },
      ];
    }),
  );
}

/** Two leaves per doorway, each a panel, a window and a cap. */
function doors(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const panelHeight: number = 0.98;
  const capHeight: number = 0.12;
  const windowHeight: number = combine(
    [1, bus.doorHeight],
    [-1, panelHeight],
    [-1, capHeight],
  );
  return DOORS.flatMap(({ door, z }) =>
    (
      [
        [`${door}Door`, z],
        [`${door}DoorFollower`, combine([1, z], [-1, bus.leaf])],
      ] as const
    ).flatMap(([leaf, aft]): IBoxRow[] => [
      {
        id: `${leaf}-cap`,
        size: [0.035, capHeight, bus.leaf],
        on: {
          part: "curb-header",
          align: { x: "max", y: "min" },
          offset: { x: 0.0175, z: aft },
        },
        by: { x: "min", y: "max", z: "min" },
        ...BODY,
      },
      {
        id: `${leaf}-window`,
        size: [0.035, windowHeight, bus.leaf],
        on: { part: `${leaf}-cap`, align: { y: "min" } },
        by: { y: "max" },
        ...GLASS,
      },
      {
        id: `${leaf}-panel`,
        size: [0.035, panelHeight, bus.leaf],
        on: { part: `${leaf}-window`, align: { y: "min" } },
        by: { y: "max" },
        ...BODY,
      },
    ]),
  );
}

/** Rows of two seats either side of the aisle, facing forward. */
function seats(aisle: number): IBoxRow[] {
  const { seat }: typeof TRANSIT_BUS = TRANSIT_BUS;
  const cushionThickness: number = 0.06;
  const middle: number = combine([0.5, aisle], [1, seat.width]);
  const support: readonly [number, number, number] = [
    0.1,
    combine([1, seat.height], [-1, cushionThickness]),
    combine([1, seat.depth], [-1, 0.17]),
  ];
  const windowWidth: number = combine([1, seat.width], [-1, 0.012]);
  return (
    [
      ["street", 1],
      ["curb", -1],
    ] as const
  ).flatMap(([name, side]) =>
    ROWS[name].flatMap((front: number): IBoxRow[] => {
      const row: string = `${name}-${front}`;
      return [
        {
          id: `${row}-support`,
          size: support,
          on: {
            part: "deck",
            align: { y: "max" },
            offset: {
              x: combine([side, middle]),
              z: combine([1, front], [-0.5, seat.depth]),
            },
          },
          by: { y: "min" },
          ...DARK,
        },
        // The window seat is a little narrower, clear of the wall.
        ...(
          [
            [-side, seat.width, side > 0 ? "max" : "min", 0],
            [
              side,
              windowWidth,
              side > 0 ? "min" : "max",
              combine([0.006, side]),
            ],
          ] as const
        ).flatMap(([place, width, edgeAlign, gap]): IBoxRow[] => [
          {
            id: `${row}-cushion-${place}`,
            size: [width, cushionThickness, seat.depth],
            on: {
              part: `${row}-support`,
              align: { y: "max" },
              ...(gap === 0 ? {} : { offset: { x: gap } }),
            },
            by: { x: edgeAlign, y: "min" },
            ...SEAT,
          },
          {
            id: `${row}-back-${place}`,
            size: [width, seat.back, 0.07],
            on: {
              part: `${row}-cushion-${place}`,
              align: { y: "max", z: "min" },
            },
            by: { y: "min", z: "max" },
            ...SEAT,
          },
        ]),
      ];
    }),
  );
}

/** The tyres with their hubs and the stanchion beside each doorway. */
function bars(): IBarRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  // A tyre stands 0.03 m in from the body's side, its width further in.
  const tread: number = combine([1, bus.half], [-1, 0.03]);
  const inside: number = combine([1, tread], [-1, bus.tyre]);
  // A pole stands a leaf and 0.18 m from its doorway's middle.
  const clear: number = combine([1, bus.leaf], [1, 0.18]);
  return [
    ...(["front", "rear"] as const).flatMap((axle) =>
      SIDES.flatMap((side): IBarRow[] => [
        {
          id: `tyre-${axle}-${side}`,
          radius: bus.radius,
          from: {
            part: null,
            offset: {
              x: combine([side, inside]),
              y: bus.radius,
              z: bus[axle],
            },
          },
          to: {
            part: null,
            offset: {
              x: combine([side, tread]),
              y: bus.radius,
              z: bus[axle],
            },
          },
          ...DARK,
        },
        {
          id: `hub-${axle}-${side}`,
          radius: 0.21,
          from: {
            part: `tyre-${axle}-${side}`,
            align: { y: "max" },
            offset: { y: -0.01 },
          },
          to: {
            part: `tyre-${axle}-${side}`,
            align: { y: "max" },
            offset: { y: 0.018 },
          },
          ...BODY,
        },
      ]),
    ),
    // Each pole stands in the vestibule, clear of the way through the door.
    ...DOORS.map(({ door, z, pole }): IBarRow => {
      const at = { x: -0.63, z: combine([1, z], [pole, clear]) };
      return {
        id: `${door}GrabRail-pole`,
        radius: combine([0.5, bus.pole]),
        from: { part: "deck", align: { y: "max" }, offset: at },
        to: { part: "roof", align: { y: "min" }, offset: at },
        color: "#e5b229",
      };
    }),
  ];
}
