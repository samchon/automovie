import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBaysRow } from "../vehicle-structures/IBaysRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { VEHICLE_LENSES } from "../vehicle-structures/VEHICLE_LENSES";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBays } from "../vehicle-structures/declareBays";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareStandingRail } from "../vehicle-structures/declareStandingRail";
import { declareStopButton } from "../vehicle-structures/declareStopButton";
import { declareVehicleLamps } from "../vehicle-structures/declareVehicleLamps";
import { mirrored } from "../vehicle-structures/mirrored";
import { stretchesBetween } from "../vehicle-structures/stretchesBetween";
import type { ITransitBusPlan } from "./ITransitBusPlan";
import { TRANSIT_BUS } from "./TRANSIT_BUS";
import { TRANSIT_BUS_AISLE_BAND } from "./TRANSIT_BUS_AISLE_BAND";
import { TRANSIT_BUS_CAB } from "./TRANSIT_BUS_CAB";
import { TRANSIT_BUS_COLORS } from "./TRANSIT_BUS_COLORS";
import { declareTransitBusCab } from "./declareTransitBusCab";
import { declareTransitBusWheels } from "./declareTransitBusWheels";
import { planTransitBus } from "./planTransitBus";

type BusDimension = AutoMovieArchetypeTransitBus.Dimension;
type BusBoxRow = IAutoMovieModelDeclaration.IBind<IBoxRow, BusDimension>;

const SIDES = [-1, 1] as const;
const UP = { x: 0, y: 1, z: 0 };

/** A low-floor city bus with its curbside doorways, its seats and a driver's place. */
export function createTransitBusArchetype(
  params: AutoMovieArchetypeTransitBus.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTransitBus.Affordance,
  BusDimension
> {
  const bus: ITransitBusPlan = planTransitBus(
    { ...TRANSIT_BUS, ...params.build },
    { ...TRANSIT_BUS_COLORS, ...params.colors },
  );
  const { door: leaf, pole, overhead, reader: taps, seat, rows } = bus;
  const { parts, connections } = declareBoxes<BusDimension>([
    ...shell(bus),
    ...streetWall(bus),
    ...curbWall(bus),
    ...housings(bus),
    ...doors(bus),
    ...seats(bus),
  ]);
  const place = { ...TRANSIT_BUS_CAB, ...params.cab };
  const cab = declareTransitBusCab(bus, place);
  const wheels = declareTransitBusWheels(bus, place);
  const lamps = declareVehicleLamps(
    SIDES.map((side) => `lamp-1-${side}`),
    bus.lamp,
  );
  const runs = bays(bus).map(declareBays);
  const doorway: number = 2 * leaf.leaf;
  const standing =
    params.standingFittings === undefined
      ? undefined
      : declareStandingRail({
          x: overhead.across,
          start: overhead.start,
          end: overhead.end,
          height: bus.floor + overhead.height,
          ceiling: bus.top,
          radius: 0.5 * pole.diameter,
          fittings: params.standingFittings,
        });
  // The stop button faces the aisle from the rearmost doorway's stanchion.
  const [rearmost] = [...bus.doorways].sort((a, b) => a.station - b.station);
  const button =
    params.standingFittings === undefined || rearmost === undefined
      ? undefined
      : declareStopButton({
          fittings: params.standingFittings,
          part: `${rearmost.id}GrabRail-pole`,
          radius: 0.5 * pole.diameter,
          out: 1,
        });
  // The fare reader tops a post just ahead of the front doorway.
  const reader =
    params.fareReader === true
      ? {
          posts: declareBars<BusDimension>([
            {
              id: "fare-post",
              radius: 0.5 * taps.post.diameter,
              from: {
                part: "deck",
                align: { y: "max" },
                offset: { x: -taps.across, z: taps.station },
              },
              to: {
                part: "deck",
                align: { y: "max" },
                offset: {
                  x: -taps.across,
                  y: taps.post.height,
                  z: taps.station,
                },
              },
              ...bus.dark,
            },
          ]),
          head: declareBoxes<BusDimension>([
            {
              id: "fare-reader",
              size: [taps.head.width, taps.head.height, taps.head.depth],
              on: { part: "fare-post", align: { y: "max" } },
              by: { y: "min" },
              ...bus.dark,
            },
          ]),
        }
      : undefined;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "transitBus",
    name: "low-floor transit bus",
    materials: lamps.materials,
    rig: {
      channels: lamps.channels,
      couplings: [
        ...wheels.couplings,
        // The two leaves of a doorway open together.
        ...bus.doorways.map(({ id }) => geared<BusDimension>(`${id}DoorFollower`, `${id}Door`)),
      ],
    },
    lights: lamps.lights,
    outputs: lamps.outputs,
    draw: {
      family: "transitBus",
      units: { aisleWidth: "m" },
      seed,
      fixed: { aisleWidth: params.aisleWidth },
      bands: { aisleWidth: TRANSIT_BUS_AISLE_BAND },
    },
    parts: [
      ...parts,
      ...runs.flatMap((run) => run.parts),
      ...declareBars(bars(bus)),
      ...wheels.parts,
      ...cab.parts,
      ...(standing?.parts ?? []),
      ...(button?.parts ?? []),
      ...(reader?.posts ?? []),
      ...(reader?.head.parts ?? []),
    ],
    fits: [...wheels.fits, ...cab.fits, ...(standing?.fits ?? []), ...(button?.fits ?? [])],
    connections: [
      ...connections,
      ...runs.flatMap((run) => run.connections),
      ...cab.connections,
      ...(standing?.connections ?? []),
      ...(button?.connections ?? []),
      ...(reader?.head.connections ?? []),
    ],
    repeats: [
      ...runs.map((run) => run.repeat),
      ...(standing?.repeats ?? []),
    ],
    relations: [
      {
        // From lock to lock the steered tyres turn free inside their arches.
        type: "apart",
        things: SIDES.map((side) => `tyre-front-${side}`),
        from: SIDES.flatMap((side) => [
          "inner",
          "cover",
          "end--1",
          "end-1",
        ].map((sheet) => `wheel-housing-front-${side}-${sheet}`)),
      },
      {
        type: "apart",
        things: ["driver-back", "driver-cushion", "steering-rim", "steering-column"],
        from: ["end-lower-1", "end-window-1", "wheel-housing-front-1-end-1"],
      },
      {
        type: "apart",
        things: ["steering-rim"],
        from: ["driver-back", "driver-cushion"],
      },
      // An opening door passes the wheel housings and the next doorway's door.
      ...bus.doorways.map(({ id }, index) => ({
        type: "apart" as const,
        things: leavesOf(id),
        from: [
          ...["front", "rear"].flatMap((axle) =>
            ["inner", "cover", "end--1", "end-1"].map(
              (sheet) => `wheel-housing-${axle}--1-${sheet}`,
            ),
          ),
          ...bus.doorways.slice(index + 1).flatMap((next) => leavesOf(next.id)),
        ],
      })),
    ],
    joints: [
      ...cab.joints,
      ...wheels.joints,
      ...(button?.joints ?? []),
      ...bus.doorways.flatMap(
      ({
        id: door,
      }): IAutoMovieModelJoint<AutoMovieArchetypeTransitBus.Affordance>[] =>
        (
          [
            { id: `${door}Door`, sign: 1 },
            { id: `${door}DoorFollower`, sign: -1 },
          ] as const
        ).map(({ id, sign }) => ({
          id,
          kind: "slider",
          at: {
            part: `${id}-panel`,
            align: { y: "min" },
            facing: { out: UP, along: { x: 0, y: 0, z: sign } },
          },
          carries: [`${id}-panel`, `${id}-window`, `${id}-cap`],
          rides: null,
          travel: leaf.leaf,
        })),
      ),
    ],
    sites: touching([
      ...cab.sites,
      ...(standing?.sites ?? []),
      ...(reader === undefined
        ? []
        : [
            {
              id: "fareReader" as const,
              at: { part: "fare-reader", align: { y: "max" as const } },
              width: taps.head.width,
              depth: taps.head.depth,
            },
          ]),
      ...bus.doorways.flatMap(
        ({
          id: door,
          station: z,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeTransitBus.Affordance>,
          BusDimension
        >[] => [
          {
            id: `${door}Doorway`,
            at: {
              part: "deck",
              align: { y: "max" },
              offset: { x: -bus.half, z },
              facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
            },
            width: doorway,
            height: leaf.height,
          },
          {
            id: `${door}Threshold`,
            at: {
              part: "deck",
              align: { y: "max" },
              offset: { x: 0.5 * bus.threshold - bus.half, z },
            },
            width: bus.threshold,
            depth: doorway,
          },
          {
            id: `${door}GrabRail`,
            symmetry: "round",
            at: {
              part: `${door}GrabRail-pole`,
              axes: "model",
              facing: { out: { x: 1, y: 0, z: 0 }, along: UP },
            },
            aperture: pole.diameter,
            length: bus.ceiling,
          },
        ],
      ),
      ...(rows.street[rows.seat] === undefined
        ? []
        : [
            sitting({
              id: "seat" as const,
              at: {
                part: `street-${rows.seat}-cushion--1`,
                align: { y: "max" as const, z: "max" as const },
              },
              width: seat.width,
              depth: seat.depth,
            }),
          ]),
      {
        id: "aisle",
        at: { part: "deck", align: { y: "max" } },
        width: { dimension: "aisleWidth" },
        depth: 2 * (bus.end - bus.endWall),
      },
    ]),
    physics: { mass: bus.mass, material: "steel" },
  };
}

/** The stations either side of each axle where its wheel arch opens. */
function arches(bus: ITransitBusPlan): Readonly<{
  rearAft: number;
  rearFore: number;
  frontAft: number;
  frontFore: number;
}> {
  const { front } = bus.axle;
  return {
    rearAft: bus.rear - bus.arch.rear,
    rearFore: bus.rear + bus.arch.rear,
    frontAft: front - bus.arch.front,
    frontFore: front + bus.arch.front,
  };
}

/** The wall above the doorways' height, the length of the bus. */
function header(bus: ITransitBusPlan): readonly [number, number, number] {
  return [bus.wall, bus.ceiling - bus.door.height, bus.length];
}

/** The floor, the roof, the two ends, the bumpers and the lamps. */
function shell(bus: ITransitBusPlan): IBoxRow[] {
  const { rearAft, rearFore, frontAft, frontFore } = arches(bus);
  const { lamp, cooler, bumper, window, body, dark, glass } = bus;
  const { width: fullWidth, length: fullLength, floorThickness: deck } = bus;
  // The deck runs between the front wells, which are the wider ones.
  const deckWidth: number = fullWidth - 2 * bus.well.front;
  return [
    {
      id: "deck",
      size: [deckWidth, deck, fullLength],
      on: { part: null, offset: { y: bus.floor } },
      by: { y: "max" },
      ...dark,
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
          size: [bus.well.front, deck, stop - start],
          on: {
            part: "deck",
            align: { x: side > 0 ? "max" : "min", y: "max" },
            offset: { z: start },
          },
          by: { x: side > 0 ? "min" : "max", y: "max", z: "min" },
          ...dark,
        }),
      ),
    ),
    // Between the rear wells the floor reaches farther out.
    ...SIDES.map(
      (side): IBoxRow => ({
        id: `deck-rear-${side}`,
        size: [bus.well.front - bus.well.rear, deck, rearFore - rearAft],
        on: {
          part: "deck",
          align: { x: side > 0 ? "max" : "min", y: "max" },
          offset: { z: bus.rear },
        },
        by: { x: side > 0 ? "min" : "max", y: "max" },
        ...dark,
      }),
    ),
    {
      id: "roof",
      size: [fullWidth, bus.roofThickness, fullLength],
      on: { part: "deck", align: { y: "max" }, offset: { y: bus.ceiling } },
      by: { y: "min" },
      ...body,
    },
    {
      id: "air-conditioning",
      size: [
        cooler.width,
        bus.height - bus.top - bus.roofThickness,
        cooler.length,
      ],
      on: {
        part: "roof",
        align: { y: "max" },
        offset: { z: cooler.start },
      },
      by: { y: "min", z: "min" },
      ...body,
    },
    ...SIDES.flatMap((end): IBoxRow[] => {
      const endAlign = end > 0 ? "max" : "min";
      return [
        {
          id: `end-lower-${end}`,
          size: [fullWidth, window.endSill, bus.endWall],
          on: { part: "deck", align: { y: "max", z: endAlign } },
          by: { y: "min", z: endAlign },
          ...body,
        },
        {
          id: `end-window-${end}`,
          size: [fullWidth, bus.ceiling - window.endSill, bus.endWall],
          on: { part: `end-lower-${end}`, align: { y: "max" } },
          by: { y: "min" },
          ...glass,
        },
        {
          id: `bumper-${end}`,
          size: [fullWidth, bumper.height, bumper.length],
          on: {
            part: "deck",
            align: { y: "max", z: endAlign },
            offset: { y: -bumper.below },
          },
          by: { y: "min", z: end > 0 ? "min" : "max" },
          ...dark,
        },
        ...SIDES.flatMap((side): IBoxRow[] => [
          {
            id: `lamp-${end}-${side}`,
            size: [lamp.width, lamp.height, lamp.depth],
            on: {
              part: `end-lower-${end}`,
              align: { x: side > 0 ? "max" : "min", y: "min", z: endAlign },
              offset: { x: -lamp.inset * side, y: lamp.above },
            },
            by: { x: side > 0 ? "max" : "min", y: "min" },
            material: end === 1 ? VEHICLE_LENSES.head : VEHICLE_LENSES.tail,
          },
          {
            id: `indicator-${end}-${side}`,
            size: [lamp.width, lamp.indicator, lamp.depth],
            on: { part: `lamp-${end}-${side}`, align: { y: "max" } },
            by: { y: "min" },
            material: side > 0 ? VEHICLE_LENSES.left : VEHICLE_LENSES.right,
          },
        ]),
      ];
    }),
  ];
}

function streetWall(bus: ITransitBusPlan): IBoxRow[] {
  const { rearAft, rearFore, frontAft, frontFore } = arches(bus);
  return [
    {
      id: "street-header",
      size: header(bus),
      on: { part: "roof", align: { x: "max", y: "min" } },
      by: { x: "max", y: "max" },
      ...bus.body,
    },
    sill(bus, 1, "street-sill-before-rear", -bus.end, rearAft),
    arch(bus, 1, "street-arch-rear", "rear"),
    sill(bus, 1, "street-sill-before-front", rearFore, frontAft),
    arch(bus, 1, "street-arch-front", "front"),
    sill(bus, 1, "street-sill-end", frontFore, bus.end),
  ];
}

/** The curb side, open at its doorways. */
function curbWall(bus: ITransitBusPlan): IBoxRow[] {
  const { rearAft, rearFore, frontAft, frontFore } = arches(bus);
  return [
    ...stretchesBetween(-bus.end, bus.end, [
      [rearAft, rearFore],
      [frontAft, frontFore],
      ...openings(bus),
    ]).map(([start, stop], index) =>
      sill(bus, -1, `curb-sill-${index}`, start, stop),
    ),
    arch(bus, -1, "curb-arch-rear", "rear"),
    arch(bus, -1, "curb-arch-front", "front"),
    {
      id: "curb-header",
      size: header(bus),
      on: { part: "roof", align: { x: "min", y: "min" } },
      by: { x: "min", y: "max" },
      ...bus.body,
    },
  ];
}

/** From where to where each doorway opens the curb side. */
function openings(bus: ITransitBusPlan): (readonly [number, number])[] {
  const { leaf } = bus.door;
  return bus.doorways.map(({ station }) => [station - leaf, station + leaf]);
}

/** The parts of a doorway's two leaves. */
function leavesOf(doorway: AutoMovieArchetypeTransitBus.DoorwayId): string[] {
  return ["Door", "DoorFollower"].flatMap((leaf) =>
    ["cap", "window", "panel"].map((piece) => `${doorway}${leaf}-${piece}`),
  );
}

/** The runs of window bays, each in equal steps no longer than the pitch. */
function bays(bus: ITransitBusPlan): IBaysRow[] {
  const { window } = bus;
  const inner: number = bus.half - bus.wall;
  const bottom: number = bus.floor + window.sill;
  const top: number = bus.floor + bus.door.height;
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
    most: window.pitch,
    post: window.post,
    frame: bus.body,
    glass: bus.glass,
  });
  return [
    run(1, "street", -bus.end, bus.end),
    ...stretchesBetween(-bus.end, bus.end, openings(bus)).map(
      ([start, stop], index) => run(-1, `curb-${index}`, start, stop),
    ),
  ];
}

function sill(
  bus: ITransitBusPlan,
  side: -1 | 1,
  id: string,
  start: number,
  stop: number,
): IBoxRow {
  const { sill: height } = bus.window;
  const outer = side > 0 ? "max" : "min";
  return {
    id,
    size: [bus.wall, bus.floor + height - bus.skirt, stop - start],
    on: {
      part: "deck",
      align: { y: "max" },
      offset: { x: side * bus.half, y: height, z: start },
    },
    by: { x: outer, y: "max", z: "min" },
    ...bus.body,
  };
}

function arch(
  bus: ITransitBusPlan,
  side: -1 | 1,
  id: string,
  axle: "front" | "rear",
): IBoxRow {
  const { sill: height } = bus.window;
  const outer = side > 0 ? "max" : "min";
  return {
    id,
    size: [bus.wall, bus.floor + height - bus.archTop, 2 * bus.arch[axle]],
    on: {
      part: "deck",
      align: { y: "max" },
      offset: { x: side * bus.half, y: height, z: station(bus, axle) },
    },
    by: { x: outer, y: "max" },
    ...bus.body,
  };
}

/** Where an axle lies along the bus. */
function station(bus: ITransitBusPlan, axle: "front" | "rear"): number {
  return axle === "front" ? bus.axle.front : bus.rear;
}

/** The sheet that closes each wheel arch above the deck. */
function housings(bus: ITransitBusPlan): IBoxRow[] {
  const { sheet } = bus.housing;
  const { dark } = bus;
  const wallHeight: number = bus.archTop - sheet - bus.floor;
  return (["front", "rear"] as const).flatMap((axle) =>
    SIDES.flatMap((side): IBoxRow[] => {
      const housingWidth: number = bus.well[axle] - bus.wall;
      const endWidth: number = housingWidth - sheet;
      const span: number = 2 * bus.arch[axle];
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
            offset: {
              x: side * (bus.well.front - bus.well[axle]),
              z: station(bus, axle),
            },
          },
          by: { x: inner, y: "min" },
          ...dark,
        },
        {
          id: `${id}-cover`,
          size: [housingWidth, sheet, span],
          on: { part: `${id}-inner`, align: { x: inner, y: "max" } },
          by: { x: inner, y: "min" },
          ...dark,
        },
        {
          id: `${id}-end--1`,
          size: [endWidth, wallHeight, sheet],
          on: { part: `${id}-inner`, align: { x: outer, y: "min", z: "min" } },
          by: { x: inner, y: "min", z: "min" },
          ...dark,
        },
        {
          id: `${id}-end-1`,
          size: [endWidth, wallHeight, sheet],
          on: { part: `${id}-inner`, align: { x: outer, y: "min", z: "max" } },
          by: { x: inner, y: "min", z: "max" },
          ...dark,
        },
      ];
    }),
  );
}

/** Two leaves per doorway, each a panel, a window and a cap. */
function doors(bus: ITransitBusPlan): IBoxRow[] {
  const { leaf: width, height, panel, cap, thickness, gap } = bus.door;
  return bus.doorways.flatMap(({ id: door, station: z }) =>
    (
      [
        [`${door}Door`, z],
        [`${door}DoorFollower`, z - width],
      ] as const
    ).flatMap(([leaf, aft]): IBoxRow[] => [
      {
        id: `${leaf}-cap`,
        size: [thickness, cap, width],
        on: {
          part: "curb-header",
          align: { x: "max", y: "min" },
          offset: { x: gap, z: aft },
        },
        by: { x: "min", y: "max", z: "min" },
        ...bus.body,
      },
      {
        id: `${leaf}-window`,
        size: [thickness, height - panel - cap, width],
        on: { part: `${leaf}-cap`, align: { y: "min" } },
        by: { y: "max" },
        ...bus.glass,
      },
      {
        id: `${leaf}-panel`,
        size: [thickness, panel, width],
        on: { part: `${leaf}-window`, align: { y: "min" } },
        by: { y: "max" },
        ...bus.body,
      },
    ]),
  );
}

/** Rows of two seats either side of the aisle, facing forward. */
function seats(bus: ITransitBusPlan): BusBoxRow[] {
  const { seat, rows } = bus;
  const support: readonly [number, number, number] = [
    seat.support.width,
    seat.height - seat.cushion,
    seat.support.depth,
  ];
  const windowWidth: number = seat.width - seat.gap;
  return (
    [
      ["street", 1],
      ["curb", -1],
    ] as const
  ).flatMap(([name, side]) =>
    rows[name].flatMap((front: number, index: number): BusBoxRow[] => {
      const row: string = `${name}-${index}`;
      return [
        {
          id: `${row}-support`,
          size: support,
          on: {
            part: "deck",
            align: { y: "max" },
            offset: {
              x: {
                operator: "+",
                left: {
                  operator: "*",
                  left: 0.5 * side,
                  right: { dimension: "aisleWidth" },
                },
                right: side * seat.width,
              },
              z: front - 0.5 * seat.depth,
            },
          },
          by: { y: "min" },
          ...bus.dark,
        },
        // The window seat is a little narrower, clear of the wall.
        ...(
          [
            [-side, seat.width, side > 0 ? "max" : "min", 0],
            [side, windowWidth, side > 0 ? "min" : "max", 0.5 * seat.gap * side],
          ] as const
        ).flatMap(([place, width, edgeAlign, gap]): BusBoxRow[] => [
          {
            id: `${row}-cushion-${place}`,
            size: [width, seat.cushion, seat.depth],
            on: {
              part: `${row}-support`,
              align: { y: "max" },
              ...(gap === 0 ? {} : { offset: { x: gap } }),
            },
            by: { x: edgeAlign, y: "min" },
            ...bus.cloth,
          },
          {
            id: `${row}-back-${place}`,
            size: [width, seat.back, seat.backThickness],
            on: {
              part: `${row}-cushion-${place}`,
              align: { y: "max", z: "min" },
            },
            by: { y: "min", z: "max" },
            ...bus.cloth,
          },
        ]),
      ];
    }),
  );
}

/** The stanchion beside each doorway. */
function bars(bus: ITransitBusPlan): IBarRow[] {
  const { diameter, across, beyondDoor } = bus.pole;
  // Each pole stands in the vestibule, clear of the way through the door.
  return bus.doorways.map(({ id: door, station: z, pole }): IBarRow => {
    const at = { x: -across, z: z + pole * (bus.door.leaf + beyondDoor) };
    return {
      id: `${door}GrabRail-pole`,
      radius: 0.5 * diameter,
      from: { part: "deck", align: { y: "max" }, offset: at },
      to: { part: "roof", align: { y: "min" }, offset: at },
      ...bus.poles,
    };
  });
}
