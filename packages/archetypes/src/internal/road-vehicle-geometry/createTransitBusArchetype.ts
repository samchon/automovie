import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTransitBus } from "../../vehicles/land/AutoMovieArchetypeTransitBus";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { boxBetween } from "../vehicle-structures/boxBetween";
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
              part: null,
              offset: { x: -bus.half, y: bus.floor, z },
              facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
            },
            width: 2 * bus.leaf,
            height: bus.doorHeight,
          },
          {
            id: `${door}Threshold`,
            kind: "surface",
            at: {
              part: null,
              offset: { x: -bus.half + 0.195, y: bus.floor, z },
            },
            width: 0.39,
            depth: 2 * bus.leaf,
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
            length: bus.ceiling - bus.floor,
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
        depth: 2 * (bus.end - 0.07),
      },
    ],
    physics: { mass: bus.mass, material: "steel" },
  };
}

/** The floor, the roof, the two ends, the bumpers and the lamps. */
function shell(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const across = [-bus.half, bus.half] as const;
  const along = [-bus.end, bus.end] as const;
  const deck = [bus.floor - bus.deck, bus.floor] as const;
  const well: number = bus.half - bus.well;
  return [
    boxBetween("deck", [-well, well], deck, along, DARK),
    // The outer strips leave a gap for each tyre.
    ...(
      [
        ["aft", -bus.end, bus.rear - bus.arch],
        ["mid", bus.rear + bus.arch, bus.front - bus.arch],
        ["fore", bus.front + bus.arch, bus.end],
      ] as const
    ).flatMap(([run, start, stop]) =>
      SIDES.map((side) =>
        boxBetween(
          `deck-edge-${run}-${side}`,
          mirrored(side, well, bus.half),
          deck,
          [start, stop],
          DARK,
        ),
      ),
    ),
    boxBetween("roof", across, [bus.ceiling, bus.ceiling + 0.27], along, BODY),
    boxBetween(
      "air-conditioning",
      [-0.825, 0.825],
      [bus.ceiling + 0.27, bus.roof],
      [-2.95, -0.35],
      BODY,
    ),
    ...SIDES.flatMap((end) => [
      boxBetween(
        `end-lower-${end}`,
        across,
        [bus.floor, bus.floor + 1.02],
        mirrored(end, bus.end - 0.07, bus.end),
        BODY,
      ),
      boxBetween(
        `end-window-${end}`,
        across,
        [bus.floor + 1.02, bus.ceiling],
        mirrored(end, bus.end - 0.07, bus.end),
        GLASS,
      ),
      boxBetween(
        `bumper-${end}`,
        across,
        [bus.floor - 0.025, bus.floor + 0.225],
        mirrored(end, bus.end, bus.end + bus.bumper),
        DARK,
      ),
      ...SIDES.map((side) =>
        boxBetween(
          `lamp-${end}-${side}`,
          mirrored(side, bus.half - 0.49, bus.half - 0.17),
          [bus.floor + 0.295, bus.floor + 0.445],
          mirrored(end, bus.end - 0.0175, bus.end + 0.0175),
          { color: end === 1 ? "#e4e4df" : "#a53f39" },
        ),
      ),
    ]),
  ];
}

function streetWall(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  return [
    boxBetween(
      "street-header",
      [bus.half - bus.wall, bus.half],
      [bus.floor + bus.doorHeight, bus.ceiling],
      [-bus.end, bus.end],
      BODY,
    ),
    sill(1, "street-sill-before-rear", -bus.end, bus.rear - bus.arch),
    arch(1, "street-arch-rear", bus.rear),
    sill(
      1,
      "street-sill-before-front",
      bus.rear + bus.arch,
      bus.front - bus.arch,
    ),
    arch(1, "street-arch-front", bus.front),
    sill(1, "street-sill-end", bus.front + bus.arch, bus.end),
  ];
}

/** The curb side, open at the two doorways. */
function curbWall(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const [entry, exit] = DOORS;
  const exitAft: number = exit.z - bus.leaf;
  const exitFore: number = exit.z + bus.leaf;
  const entryAft: number = entry.z - bus.leaf;
  const entryFore: number = entry.z + bus.leaf;
  return [
    sill(-1, "curb-rear-sill-before-rear", -bus.end, bus.rear - bus.arch),
    arch(-1, "curb-rear-arch-rear", bus.rear),
    sill(-1, "curb-rear-sill-end", bus.rear + bus.arch, exitAft),
    sill(
      -1,
      "curb-middle-sill-before-front",
      exitFore,
      bus.front - bus.arch,
    ),
    arch(-1, "curb-middle-arch-front", bus.front),
    sill(-1, "curb-middle-sill-end", bus.front + bus.arch, entryAft),
    sill(-1, "curb-front-sill-end", entryFore, bus.end),
    boxBetween(
      "curb-header",
      [-bus.half, -bus.half + bus.wall],
      [bus.floor + bus.doorHeight, bus.ceiling],
      [-bus.end, bus.end],
      BODY,
    ),
  ];
}

/** The runs of window bays, each in equal steps of at most 1.45 m. */
function bays(): IBaysRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const [entry, exit] = DOORS;
  const run = (
    side: -1 | 1,
    id: string,
    start: number,
    stop: number,
  ): IBaysRow => ({
    id,
    x: mirrored(side, bus.half - bus.wall, bus.half),
    y: [bus.floor + 0.93, bus.floor + bus.doorHeight],
    z: [start, stop],
    most: 1.45,
    post: 0.07,
    frame: BODY,
    glass: GLASS,
  });
  return [
    run(1, "street", -bus.end, bus.end),
    run(-1, "curb-rear", -bus.end, exit.z - bus.leaf),
    run(-1, "curb-middle", exit.z + bus.leaf, entry.z - bus.leaf),
    run(-1, "curb-front", entry.z + bus.leaf, bus.end),
  ];
}

function sill(
  side: -1 | 1,
  id: string,
  start: number,
  stop: number,
): IBoxRow {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  return boxBetween(
    id,
    mirrored(side, bus.half - bus.wall, bus.half),
    [bus.skirt, bus.floor + 0.93],
    [start, stop],
    BODY,
  );
}

function arch(side: -1 | 1, id: string, axle: number): IBoxRow {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  return boxBetween(
    id,
    mirrored(side, bus.half - bus.wall, bus.half),
    [bus.archTop, bus.floor + 0.93],
    [axle - bus.arch, axle + bus.arch],
    BODY,
  );
}

/** The sheet that closes each wheel arch above the deck. */
function housings(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const sheet: number = 0.04;
  const inner: number = bus.half - bus.well;
  const outer: number = bus.half - bus.wall;
  const y = [bus.floor, bus.archTop - sheet] as const;
  return (["front", "rear"] as const).flatMap((axle) =>
    SIDES.flatMap((side): IBoxRow[] => {
      const id: string = `wheel-housing-${axle}-${side}`;
      const aft: number = bus[axle] - bus.arch;
      const fore: number = bus[axle] + bus.arch;
      return [
        boxBetween(
          `${id}-cover`,
          mirrored(side, inner, outer),
          [bus.archTop - sheet, bus.archTop],
          [aft, fore],
          DARK,
        ),
        boxBetween(
          `${id}-inner`,
          mirrored(side, inner, inner + sheet),
          y,
          [aft, fore],
          DARK,
        ),
        boxBetween(
          `${id}-end--1`,
          mirrored(side, inner + sheet, outer),
          y,
          [aft, aft + sheet],
          DARK,
        ),
        boxBetween(
          `${id}-end-1`,
          mirrored(side, inner + sheet, outer),
          y,
          [fore - sheet, fore],
          DARK,
        ),
      ];
    }),
  );
}

/** Two leaves per doorway, each a panel, a window and a cap. */
function doors(): IBoxRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  const inner: number = -bus.half + bus.wall + 0.0175;
  const x = [inner, inner + 0.035] as const;
  const top: number = bus.floor + bus.doorHeight;
  return DOORS.flatMap(({ door, z }) =>
    (
      [
        [`${door}Door`, z, z + bus.leaf],
        [`${door}DoorFollower`, z - bus.leaf, z],
      ] as const
    ).flatMap(([leaf, aft, fore]) => [
      boxBetween(
        `${leaf}-panel`,
        x,
        [bus.floor, bus.floor + 0.98],
        [aft, fore],
        BODY,
      ),
      boxBetween(
        `${leaf}-window`,
        x,
        [bus.floor + 0.98, top - 0.12],
        [aft, fore],
        GLASS,
      ),
      boxBetween(`${leaf}-cap`, x, [top - 0.12, top], [aft, fore], BODY),
    ]),
  );
}

/** Rows of two seats either side of the aisle, facing forward. */
function seats(aisle: number): IBoxRow[] {
  const { floor, seat }: typeof TRANSIT_BUS = TRANSIT_BUS;
  const top: number = floor + seat.height;
  const edge: number = sumArchetypeTerms([0.5, aisle]);
  const middle: number = sumArchetypeTerms([1, edge], [seat.width]);
  const supportInner: number = sumArchetypeTerms([1, middle], [-0.05]);
  const supportOuter: number = sumArchetypeTerms([1, middle], [0.05]);
  const windowInner: number = sumArchetypeTerms([1, middle], [0.006]);
  const windowOuter: number = sumArchetypeTerms(
    [1, middle],
    [seat.width],
    [-0.006],
  );
  return (
    [
      ["street", 1],
      ["curb", -1],
    ] as const
  ).flatMap(([name, side]) =>
    ROWS[name].flatMap((front: number): IBoxRow[] => {
      const row: string = `${name}-${front}`;
      const back: number = front - seat.depth;
      return [
        boxBetween(
          `${row}-support`,
          mirrored(side, supportInner, supportOuter),
          [floor, top - 0.06],
          [back + 0.085, front - 0.085],
          DARK,
        ),
        // The window seat is a little narrower, clear of the wall.
        ...(
          [
            [-side, edge, middle],
            [side, windowInner, windowOuter],
          ] as const
        ).flatMap(([place, inner, outer]) => [
          boxBetween(
            `${row}-cushion-${place}`,
            mirrored(side, inner, outer),
            [top - 0.06, top],
            [back, front],
            SEAT,
          ),
          boxBetween(
            `${row}-back-${place}`,
            mirrored(side, inner, outer),
            [top, top + seat.back],
            [back - 0.07, back],
            SEAT,
          ),
        ]),
      ];
    }),
  );
}

/** The tyres with their hubs and the stanchion beside each doorway. */
function bars(): IBarRow[] {
  const bus: typeof TRANSIT_BUS = TRANSIT_BUS;
  return [
    ...(["front", "rear"] as const).flatMap((axle) =>
      SIDES.flatMap((side): IBarRow[] => [
        {
          id: `tyre-${axle}-${side}`,
          radius: bus.radius,
          from: {
            part: null,
            offset: {
              x: side * (bus.half - bus.tyre - 0.03),
              y: bus.radius,
              z: bus[axle],
            },
          },
          to: {
            part: null,
            offset: {
              x: side * (bus.half - 0.03),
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
            part: null,
            offset: {
              x: side * (bus.half - 0.04),
              y: bus.radius,
              z: bus[axle],
            },
          },
          to: {
            part: null,
            offset: {
              x: side * (bus.half - 0.012),
              y: bus.radius,
              z: bus[axle],
            },
          },
          ...BODY,
        },
      ]),
    ),
    // Each pole stands in the vestibule, clear of the way through the door.
    ...DOORS.map(({ door, z, pole }): IBarRow => {
      const at = { x: -0.63, z: z + pole * (bus.leaf + 0.18) };
      return {
        id: `${door}GrabRail-pole`,
        radius: bus.pole / 2,
        from: { part: null, offset: { ...at, y: bus.floor } },
        to: { part: null, offset: { ...at, y: bus.ceiling } },
        color: "#e5b229",
      };
    }),
  ];
}
