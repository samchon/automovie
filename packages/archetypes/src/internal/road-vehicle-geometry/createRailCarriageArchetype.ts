import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { touching } from "../contact-surfaces/touching";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBaysRow } from "../vehicle-structures/IBaysRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBays } from "../vehicle-structures/declareBays";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareStandingRail } from "../vehicle-structures/declareStandingRail";
import { declareStopButton } from "../vehicle-structures/declareStopButton";
import { mirrored } from "../vehicle-structures/mirrored";
import { RAIL_CARRIAGE_BANDS } from "./RAIL_CARRIAGE_BANDS";
import { RAIL_CARRIAGE_BUILD } from "./RAIL_CARRIAGE_BUILD";
import { RAIL_CARRIAGE_COLORS } from "./RAIL_CARRIAGE_COLORS";
import { RAIL_CARRIAGE_DOORS } from "./RAIL_CARRIAGE_DOORS";
import { RAIL_CARRIAGE_UNITS } from "./RAIL_CARRIAGE_UNITS";
import type { RailCarriageDoorPair } from "./RailCarriageDoorPair";
import { sitting } from "../contact-surfaces/sitting";

type Affordance = AutoMovieArchetypeRailCarriage.Affordance;
type Build = AutoMovieArchetypeRailCarriage.IBuild;
type RailDimension = AutoMovieArchetypeRailCarriage.Dimension;
type RailBoxRow = IAutoMovieModelDeclaration.IBind<IBoxRow, RailDimension>;

const ENDS = [-1, 1] as const;
const UP = { x: 0, y: 1, z: 0 };

const SIDES = [
  { side: "far", sign: -1, doors: RAIL_CARRIAGE_DOORS.far },
  { side: "platform", sign: 1, doors: RAIL_CARRIAGE_DOORS.platform },
] as const;

/** A rapid-transit middle car with three door pairs on each side. */
export function createRailCarriageArchetype(
  params: AutoMovieArchetypeRailCarriage.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, RailDimension> {
  const plan: IPlan = planOf(
    { ...RAIL_CARRIAGE_BUILD, ...params.build },
    { ...RAIL_CARRIAGE_COLORS, ...params.colors },
  );
  const { door, seat, pole, overhead, aisle } = plan;
  const { parts, connections } = declareBoxes<RailDimension>([
    ...shell(plan),
    ...SIDES.flatMap(({ side, sign, doors }) => flank(plan, side, sign, doors)),
    ...running(plan),
    ...seats(plan),
  ]);
  const runs = bays(plan).map(declareBays);
  const fittings = params.standingFittings;
  const standing =
    fittings === undefined
      ? undefined
      : declareStandingRail({
          x: aisle,
          start: -0.5 * overhead.length,
          end: 0.5 * overhead.length,
          height: plan.floor + overhead.height,
          ceiling: plan.floor + plan.ceiling,
          radius: 0.5 * pole.diameter,
          fittings,
        });
  // The stop button faces the aisle from the pole inside the principal doorway.
  const button =
    fittings === undefined
      ? undefined
      : declareStopButton({
          part: "grab-rail-1-1",
          radius: 0.5 * pole.diameter,
          out: -1,
          fittings,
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
      choices: {
        sizes: specimenChoice<RailDimension>(
          params.sizes,
          RAIL_CARRIAGE_BANDS,
          RAIL_CARRIAGE_UNITS,
        ),
      },
      constraints: [
        {
          terms: { seatHeight: 1 },
          minimum: seat.pad,
          reason: "A seat's pad lies on its base.",
        },
      ],
    },
    parts: [
      ...parts,
      ...runs.flatMap((run) => run.parts),
      ...declareBars(bars(plan)),
      ...(standing?.parts ?? []),
      ...(button?.parts ?? []),
    ],
    fits: [
      ...(standing?.fits ?? []),
      ...(button?.fits ?? []),
      // An axle ends in the middles of its wheels and runs through the foot of its truck.
      ...ENDS.flatMap((end) => [
        ...ENDS.map((axle) => ({
          parts: [`axle-${end}-${axle}`, ...ENDS.map((side) => `wheel-${end}-${axle}-${side}`)],
          depth: 0.5 * plan.truck.tread,
        })),
        {
          parts: [`truck-${end}`, ...ENDS.map((axle) => `axle-${end}-${axle}`)],
          depth: Math.max(0, plan.truck.wheel + plan.truck.axle - plan.truck.foot),
        },
      ]),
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
    relations: [
      // A leaf slides past the liner beside it.
      ...SIDES.flatMap(({ doors }) =>
        doors.flat().map((leaf) => ({
          type: "apart" as const,
          things: [`${leaf}-lower`, `${leaf}-glass`, `${leaf}-cap`],
          from: [`${leaf}-liner`],
        })),
      ),
      // A truck turns and rolls below the floor.
      ...ENDS.map((end) => ({
        type: "apart" as const,
        things: [
          `truck-${end}`,
          ...ENDS.flatMap((axle) =>
            ENDS.map((side) => `wheel-${end}-${axle}-${side}`),
          ),
        ],
        from: ["cabin-floor", "floor-edge-far", "floor-edge-platform"],
      })),
      // Its frame lies between the wheels.
      ...ENDS.map((end) => ({
        type: "apart" as const,
        things: ENDS.flatMap((axle) =>
          ENDS.map((side) => `wheel-${end}-${axle}-${side}`),
        ),
        from: [`truck-${end}`],
      })),
    ],
    joints: [
      ...(button?.joints ?? []),
      ...SIDES.flatMap(({ doors }) =>
        doors.flatMap(
          (
            [leader, follower]: RailCarriageDoorPair,
          ): IAutoMovieModelJoint<Affordance>[] =>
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
              travel: door.leaf,
              ...(along === 1
                ? {}
                : { follows: { type: "ratio", id: leader, ratio: 1 } }),
            })),
        ),
      ),
      ...trucks(plan),
    ],
    sites: touching([
      ...(standing?.sites ?? []),
      sitting({
        // The aisle seat of the far side's first row behind the middle doors.
        id: "seat",
        at: {
          part: "seat-pad-front-0--1",
          align: { x: "max", y: "max", z: "max" },
          offset: { x: -0.5 * seat.width },
        },
        width: seat.width,
        depth: seat.depth,
      }),
      {
        id: "grabRail",
        symmetry: "round",
        at: {
          part: "grab-rail-1-1",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: UP },
        },
        aperture: pole.diameter,
        length: plan.ceiling,
      },
      {
        id: "threshold",
        at: { part: "floor-edge-platform", align: { y: "max" } },
        width: plan.threshold,
        depth: 2 * door.leaf,
      },
      {
        id: "doorway",
        at: {
          part: "floor-edge-platform",
          align: { x: "max", y: "max" },
          facing: { out: UP, along: { x: 0, y: 0, z: -1 } },
        },
        width: 2 * door.leaf,
        height: door.height,
      },
      {
        id: "aisle",
        at: { part: "cabin-floor", align: { y: "max" } },
        width: 2 * aisle,
        depth: 2 * (plan.end - plan.endWall),
      },
    ]),
    physics: { mass: plan.mass, material: "steel" },
  };
}

/** The build with the few places that several of its parts share. */
interface IPlan extends Build {
  /** Half the width over all. */
  half: number;

  /** From the middle to an end wall's outer face. */
  end: number;

  /** Half the aisle between the seats and the gangway at each end. */
  aisle: number;

  /** The stretches of a side's wall between its doorways. */
  runs: readonly (readonly [number, number])[];

  /** The looks of the body, of what is under it, of the glazing and of the seats. */
  steel: { color: string; surface: "steel" };
  dark: { color: string };
  glass: { color: string; density: number };
  cloth: { color: string };
}

function planOf(
  build: Build,
  colors: Readonly<Record<AutoMovieArchetypeRailCarriage.Colored, string>>,
): IPlan {
  const { door, seat } = build;
  const half: number = 0.5 * build.width;
  const end: number = 0.5 * build.length - build.coupler.length;
  return {
    ...build,
    half,
    end,
    aisle: half - build.wall - 2 * seat.width,
    runs: [
      [-end, -door.pitch - door.leaf],
      [-door.pitch + door.leaf, -door.leaf],
      [door.leaf, door.pitch - door.leaf],
      [door.pitch + door.leaf, end],
    ],
    steel: { color: colors.body, surface: "steel" },
    dark: { color: colors.under },
    glass: { color: colors.glass, density: build.glassDensity },
    cloth: { color: colors.seats },
  };
}

/** The floor, the roof and the end walls either side of each gangway. */
function shell(plan: IPlan): IBoxRow[] {
  const { ceiling, steel } = plan;
  return [
    {
      id: "cabin-floor",
      size: [plan.width - 2 * plan.threshold, plan.floorThickness, 2 * plan.end],
      on: { part: null, offset: { y: plan.floor } },
      by: { y: "max" },
      ...plan.dark,
    },
    {
      id: "roof",
      size: [plan.width, plan.height - plan.floor - ceiling, 2 * plan.end],
      on: {
        part: "cabin-floor",
        align: { y: "max" },
        offset: { y: ceiling },
      },
      by: { y: "min" },
      ...steel,
    },
    ...ENDS.flatMap((end) =>
      ENDS.map(
        (side): IBoxRow => ({
          id: `end-wall-${end}-${side}`,
          size: [plan.half - plan.aisle, ceiling, plan.endWall],
          on: {
            part: "cabin-floor",
            align: { y: "max", z: end > 0 ? "max" : "min" },
            offset: { x: side * plan.half },
          },
          by: {
            x: side > 0 ? "max" : "min",
            y: "min",
            z: end > 0 ? "max" : "min",
          },
          ...steel,
        }),
      ),
    ),
  ];
}

/** The window bays of every stretch of the walls. */
function bays(plan: IPlan): IBaysRow[] {
  const { window, floor } = plan;
  return SIDES.flatMap(({ side, sign }) =>
    plan.runs.map(
      ([start, stop], run: number): IBaysRow => ({
        id: `window-${side}-${run}`,
        x: mirrored(sign, plan.half - plan.wall, plan.half),
        y: [floor + window.sill, floor + plan.door.height - window.lintel],
        z: [start, stop],
        most: window.pitch,
        post: window.post,
        frame: plan.steel,
        glass: plan.glass,
      }),
    ),
  );
}

/** One side: its floor edge and header, and the walls between its doorways. */
function flank(
  plan: IPlan,
  side: string,
  sign: -1 | 1,
  doors: readonly RailCarriageDoorPair[],
): IBoxRow[] {
  const { door, wall, window, steel } = plan;
  const outer = sign > 0 ? "max" : "min";
  const inner = sign > 0 ? "min" : "max";
  return [
    {
      id: `floor-edge-${side}`,
      size: [plan.threshold, plan.floorThickness, 2 * plan.end],
      on: { part: "cabin-floor", align: { x: outer, y: "max" } },
      by: { x: inner, y: "max" },
      ...steel,
    },
    {
      id: `header-${side}`,
      size: [wall, plan.ceiling - door.height, 2 * plan.end],
      on: { part: "roof", align: { x: outer, y: "min" } },
      by: { x: outer, y: "max" },
      ...steel,
    },
    ...plan.runs.flatMap(([start, stop], run: number): IBoxRow[] => {
      const bay: string = `${side}-${run}`;
      return [
        {
          id: `sill-${bay}`,
          size: [wall, window.sill, stop - start],
          on: {
            part: `floor-edge-${side}`,
            align: { x: outer, y: "max" },
            offset: { z: start },
          },
          by: { x: outer, y: "min", z: "min" },
          ...steel,
        },
        {
          id: `lintel-${bay}`,
          size: [wall, window.lintel, stop - start],
          on: {
            part: `header-${side}`,
            align: { x: outer, y: "min" },
            offset: { z: start },
          },
          by: { x: outer, y: "max", z: "min" },
          ...steel,
        },
      ];
    }),
    // The leaves slide between the skin and a liner inside it.
    ...doors.flatMap(([leader, follower], index: number) => {
      const station: number = (index - 1) * door.pitch;
      return (
        [
          [leader, station, station + door.leaf],
          [follower, station - door.leaf, station - 2 * door.leaf],
        ] as const
      ).flatMap(([leaf, aft, pocket]): IBoxRow[] => [
        {
          id: `${leaf}-lower`,
          size: [door.thickness, door.lower, door.leaf],
          on: {
            part: `floor-edge-${side}`,
            align: { x: outer, y: "max" },
            offset: { x: -door.inset * sign, z: aft },
          },
          by: { x: outer, y: "min", z: "min" },
          ...steel,
        },
        {
          id: `${leaf}-glass`,
          size: [door.thickness, door.height - door.lower - door.cap, door.leaf],
          on: { part: `${leaf}-lower`, align: { y: "max" } },
          by: { y: "min" },
          ...plan.glass,
        },
        {
          id: `${leaf}-cap`,
          size: [door.thickness, door.cap, door.leaf],
          on: { part: `${leaf}-glass`, align: { y: "max" } },
          by: { y: "min" },
          ...steel,
        },
        {
          id: `${leaf}-liner`,
          size: [door.liner, door.lower, door.leaf],
          on: {
            part: `floor-edge-${side}`,
            align: { x: outer, y: "max" },
            offset: { x: -door.linerInset * sign, z: pocket },
          },
          by: { x: outer, y: "min", z: "min" },
          ...steel,
        },
      ]);
    }),
  ];
}

/** The coupler, truck frame and bolster at each end. */
function running(plan: IPlan): IBoxRow[] {
  const { truck, coupler, dark } = plan;
  return ENDS.flatMap((end): IBoxRow[] => [
    {
      id: `coupler-${end}`,
      size: [coupler.width, coupler.height, coupler.length + coupler.shank],
      on: {
        part: "cabin-floor",
        align: { y: "min", z: end > 0 ? "max" : "min" },
        offset: { z: end * coupler.length },
      },
      by: { y: "max", z: end > 0 ? "max" : "min" },
      ...dark,
    },
    {
      id: `truck-${end}`,
      size: [truck.width, truck.height, truck.length],
      on: { part: null, offset: { y: truck.foot, z: 0.5 * end * truck.apart } },
      by: { y: "min" },
      ...dark,
    },
    {
      id: `bolster-${end}`,
      size: [
        truck.width,
        plan.floor - plan.floorThickness - truck.foot - truck.height,
        truck.bolster,
      ],
      on: { part: `truck-${end}`, align: { y: "max" } },
      by: { y: "min" },
      ...dark,
    },
  ]);
}

/** Each truck's turn under the floor and its two wheelsets' roll. */
function trucks(plan: IPlan): IAutoMovieModelJoint<Affordance>[] {
  const { truck } = plan;
  return ENDS.flatMap((end): IAutoMovieModelJoint<Affordance>[] => {
    const name = end > 0 ? "frontTruck" : "rearTruck";
    const middle: number = 0.5 * end * truck.apart;
    return [
      {
        id: name,
        kind: "hinge",
        at: {
          part: null,
          offset: { y: truck.foot + truck.height, z: middle },
          facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
        },
        travel: truck.swing,
        reverse: truck.swing,
        carries: [`truck-${end}`, `bolster-${end}`],
        rides: null,
      },
      ...ENDS.map(
        (axle): IAutoMovieModelJoint<Affordance> => ({
          id: `${name}${axle > 0 ? "Front" : "Rear"}Axle`,
          kind: "hinge",
          endless: true,
          at: {
            part: null,
            offset: {
              y: truck.wheel,
              z: middle + 0.5 * axle * truck.wheelbase,
            },
            facing: { out: { x: 1, y: 0, z: 0 }, along: UP },
          },
          rollingRadius: truck.wheel,
          carries: [
            `axle-${end}-${axle}`,
            ...ENDS.map((side) => `wheel-${end}-${axle}-${side}`),
          ],
          rides: name,
        }),
      ),
    ];
  });
}

/** The rows either side of the aisle in the two bays behind the doors. */
function seats(plan: IPlan): RailBoxRow[] {
  const { seat, door } = plan;
  const base: IAutoMovieModelDeclaration.IArithmetic<RailDimension> = {
    operator: "-",
    left: { dimension: "seatHeight" },
    right: seat.pad,
  };
  const look = plan.cloth;
  const width: number = 2 * seat.width;
  const inset: number = 2 * door.leaf + seat.behindDoor;
  return (
    [
      ["rear", -door.pitch],
      ["front", 0],
    ] as const
  ).flatMap(([bay, station]) =>
    Array.from({ length: seat.rows }, (_, row) => row).flatMap((row: number) =>
      ENDS.flatMap((side): RailBoxRow[] => {
        const key: string = `${bay}-${row}-${side}`;
        const outer = side > 0 ? "max" : "min";
        return [
          {
            id: `seat-base-${key}`,
            size: [width, base, seat.depth],
            on: {
              part: `floor-edge-${side > 0 ? "platform" : "far"}`,
              align: { x: outer, y: "max" },
              offset: {
                x: -side * plan.wall,
                z: station + inset + row * seat.pitch,
              },
            },
            by: { x: outer, y: "min", z: "min" },
            ...plan.dark,
          },
          {
            id: `seat-pad-${key}`,
            size: [width, seat.pad, seat.depth],
            on: { part: `seat-base-${key}`, align: { y: "max" } },
            by: { y: "min" },
            ...look,
          },
          {
            id: `seat-back-${key}`,
            size: [width, seat.back, seat.backThickness],
            on: {
              part: `seat-pad-${key}`,
              align: { y: "max", z: "min" },
            },
            by: { y: "min", z: "max" },
            ...look,
          },
        ];
      }),
    ),
  );
}

/** The wheelsets and the grab poles just inside each doorway. */
function bars(plan: IPlan): IBarRow[] {
  const { truck, pole, door, dark } = plan;
  const rail: number = 0.5 * truck.gauge;
  return [
    ...ENDS.flatMap((end) =>
      ENDS.flatMap((axle): IBarRow[] => {
        const id: string = `axle-${end}-${axle}`;
        const place = {
          y: truck.wheel,
          z: 0.5 * end * truck.apart + 0.5 * axle * truck.wheelbase,
        };
        return [
          {
            id,
            radius: truck.axle,
            from: { part: null, offset: { x: -rail, ...place } },
            to: { part: null, offset: { x: rail, ...place } },
            ...dark,
          },
          ...ENDS.map((side): IBarRow => {
            const face = (x: number) =>
              ({
                part: id,
                align: { y: side > 0 ? "max" : "min" },
                axes: "model",
                offset: { x },
              }) as const;
            return {
              id: `wheel-${end}-${axle}-${side}`,
              radius: truck.wheel,
              from: face(-0.5 * truck.tread),
              to: face(0.5 * truck.tread),
              ...dark,
            };
          }),
        ];
      }),
    ),
    ...[-1, 0, 1].flatMap((station: number) =>
      ENDS.map((side): IBarRow => {
        const outer = side > 0 ? "max" : "min";
        const at = {
          x: -pole.inboard * side,
          z: station * door.pitch + door.leaf + pole.beyondDoor,
        };
        return {
          id: `grab-rail-${station + 1}-${side}`,
          radius: 0.5 * pole.diameter,
          from: {
            part: `floor-edge-${side > 0 ? "platform" : "far"}`,
            align: { x: outer, y: "max" },
            offset: at,
          },
          to: {
            part: "roof",
            align: { x: outer, y: "min" },
            offset: at,
          },
          ...plan.steel,
        };
      }),
    ),
  ];
}
