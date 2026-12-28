import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { larger } from "../authored-measures/larger";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { geared } from "../rig-ties/geared";
import type { IBarRow } from "../vehicle-structures/IBarRow";
import type { IBaysRow } from "../vehicle-structures/IBaysRow";
import type { IBoxRow } from "../vehicle-structures/IBoxRow";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBays } from "../vehicle-structures/declareBays";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { declareStandingRail } from "../vehicle-structures/declareStandingRail";
import { declareStopButton } from "../vehicle-structures/declareStopButton";
import { mirrored } from "../vehicle-structures/mirrored";
import { stretchesBetween } from "../vehicle-structures/stretchesBetween";
import { RAIL_CARRIAGE_BANDS } from "./RAIL_CARRIAGE_BANDS";
import { RAIL_CARRIAGE_BUILD } from "./RAIL_CARRIAGE_BUILD";
import { RAIL_CARRIAGE_COLORS } from "./RAIL_CARRIAGE_COLORS";
import { RAIL_CARRIAGE_UNITS } from "./RAIL_CARRIAGE_UNITS";

type Affordance = AutoMovieArchetypeRailCarriage.Affordance;
type Build = AutoMovieArchetypeRailCarriage.IBuild;
type RailDimension = AutoMovieArchetypeRailCarriage.Dimension;
type RailBoxRow = IAutoMovieModelDeclaration.IBind<IBoxRow, RailDimension>;

const ENDS = [-1, 1] as const;
const UP = { x: 0, y: 1, z: 0 };

const SIDES = [
  { side: "far", sign: -1 },
  { side: "platform", sign: 1 },
] as const;

/** A rail car with its doorways in both sides, its rows of seats and its trucks. */
export function createRailCarriageArchetype(
  params: AutoMovieArchetypeRailCarriage.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, RailDimension> {
  const plan: IPlan = planOf(
    { ...RAIL_CARRIAGE_BUILD, ...params.build },
    { ...RAIL_CARRIAGE_COLORS, ...params.colors },
  );
  const { door, seat, pole, overhead, aisle, doorways, bogies } = plan;
  const principal = doorways.platform[Math.floor(
    0.5 * doorways.platform.length,
  )];
  const seated: number = plan.rows
    .map(({ count, side }) => count > 0 && side !== "platform")
    .lastIndexOf(true);
  const { parts, connections } = declareBoxes<RailDimension>([
    ...shell(plan),
    ...SIDES.flatMap(({ side, sign }) => flank(plan, side, sign)),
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
    fittings === undefined || principal === undefined
      ? undefined
      : declareStopButton({
          part: `grab-rail-${principal.id}`,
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
      ...bogies.flatMap(({ id, axles }) => [
        ...axles.map(({ part, wheels }) => ({
          parts: [part, ...wheels],
          depth: 0.5 * plan.truck.tread,
        })),
        {
          parts: [`${id}-frame`, ...axles.map(({ part }) => part)],
          depth: larger(0, plan.truck.wheel + plan.truck.axle - plan.truck.foot),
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
      // A leaf slides past the liner beside it and the leaves of the next doorway.
      ...SIDES.flatMap(({ side }) =>
        doorways[side].flatMap(({ id }, index) =>
          leavesOf(id).map((leaf) => ({
            type: "apart" as const,
            things: panesOf(leaf),
            from: [
              `${leaf}-liner`,
              ...doorways[side]
                .slice(index + 1)
                .flatMap((next) => leavesOf(next.id).flatMap(panesOf)),
            ],
          })),
        ),
      ),
      // A truck turns and rolls below the floor, clear of the next one.
      ...bogies.map((bogie, index) => ({
        type: "apart" as const,
        things: undercarriageOf(bogie),
        from: [
          "cabin-floor",
          "floor-edge-far",
          "floor-edge-platform",
          ...bogies.slice(index + 1).flatMap(undercarriageOf),
        ],
      })),
      // Its frame lies between the wheels, and each wheelset clears the next.
      ...bogies.flatMap(({ id, axles }) =>
        axles.map(({ wheels }, index) => ({
          type: "apart" as const,
          things: wheels,
          from: [
            `${id}-frame`,
            ...axles.slice(index + 1).flatMap((next) => next.wheels),
          ],
        })),
      ),
    ],
    joints: [
      ...(button?.joints ?? []),
      ...SIDES.flatMap(({ side }) =>
        doorways[side].flatMap(
          ({ id: leader }): IAutoMovieModelJoint<Affordance>[] =>
            (
              [
                [leader, 1],
                [`${leader}Follower`, -1],
              ] as const
            ).map(([leaf, along]) => ({
              id: leaf,
              kind: "slider",
              at: {
                part: `${leaf}-lower`,
                align: { y: "min" },
                facing: { out: UP, along: { x: 0, y: 0, z: along } },
              },
              carries: panesOf(leaf),
              rides: null,
              travel: door.leaf,
            })),
        ),
      ),
      ...turns(plan),
    ],
    // The two leaves of a doorway open together.
    rig: {
      couplings: SIDES.flatMap(({ side }) =>
        doorways[side].map(({ id }) => geared<RailDimension>(`${id}Follower`, id)),
      ),
    },
    sites: touching([
      ...(standing?.sites ?? []),
      ...(seated === -1
        ? []
        : [
            sitting({
              // The far side's aisle seat.
              id: "seat" as const,
              at: {
                part: `seat-pad-${seated}-0--1`,
                align: { x: "max" as const, y: "max" as const, z: "max" as const },
                offset: { x: -0.5 * seat.width },
              },
              width: seat.width,
              depth: seat.depth,
            }),
          ]),
      ...(principal === undefined
        ? []
        : [
            {
              id: "grabRail" as const,
              symmetry: "round" as const,
              at: {
                part: `grab-rail-${principal.id}`,
                axes: "model" as const,
                facing: { out: { x: -1, y: 0, z: 0 }, along: UP },
              },
              aperture: pole.diameter,
              length: plan.ceiling,
            },
            {
              id: "threshold" as const,
              at: {
                part: "floor-edge-platform",
                align: { y: "max" as const },
                offset: { z: principal.station },
              },
              width: plan.threshold,
              depth: 2 * door.leaf,
            },
            {
              id: "doorway" as const,
              at: {
                part: "floor-edge-platform",
                align: { x: "max" as const, y: "max" as const },
                offset: { z: principal.station },
                facing: { out: UP, along: { x: 0, y: 0, z: -1 } },
              },
              width: 2 * door.leaf,
              height: door.height,
            },
          ]),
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

type Side = (typeof SIDES)[number]["side"];

/** A doorway's two leaves, the leader first. */
function leavesOf(doorway: string): string[] {
  return [doorway, `${doorway}Follower`];
}

/** The parts of a leaf. */
function panesOf(leaf: string): string[] {
  return ["lower", "glass", "cap"].map((piece) => `${leaf}-${piece}`);
}

/** The parts of a truck that must clear the floor and the next truck. */
function undercarriageOf({ id, axles }: IBogie): string[] {
  return [`${id}-frame`, ...axles.flatMap(({ wheels }) => wheels)];
}

/** A truck with its wheelsets, from the rear one to the front one. */
interface IBogie {
  id: AutoMovieArchetypeRailCarriage.TruckId;
  station: number;
  axles: IAxle[];
}

/** One wheelset: its joint, its station and the ids of its parts. */
interface IAxle {
  id: Affordance;
  station: number;
  part: string;

  /** The wheels on the far side and on the platform side. */
  wheels: string[];
}

/** The trucks with every wheelset at its station. */
function bogiesOf({ trucks, truck }: Build): IBogie[] {
  return trucks.map(({ id, station, axles }) => {
    const places = [
      ...(axles ?? ENDS.map((end) => 0.5 * end * truck.wheelbase)),
    ].sort((a, b) => a - b);
    return {
      id,
      station,
      axles: places.map((place, index): IAxle => ({
        id:
          index === places.length - 1
            ? `${id}FrontAxle`
            : index === 0
              ? `${id}RearAxle`
              : `${id}MiddleAxle${index}`,
        station: station + place,
        part: `${id}-axle-${index}`,
        wheels: ENDS.map((side) => `${id}-wheel-${index}-${side}`),
      })),
    };
  });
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
  runs: Readonly<Record<Side, readonly (readonly [number, number])[]>>;

  /** The trucks with their wheelsets. */
  bogies: readonly IBogie[];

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
  const runs = (side: Side) =>
    stretchesBetween(
      -end,
      end,
      build.doorways[side].map(
        ({ station }) => [station - door.leaf, station + door.leaf] as const,
      ),
    );
  return {
    ...build,
    half,
    end,
    aisle: half - build.wall - 2 * seat.width,
    runs: { far: runs("far"), platform: runs("platform") },
    bogies: bogiesOf(build),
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
    plan.runs[side].map(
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
  side: Side,
  sign: -1 | 1,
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
    ...plan.runs[side].flatMap(([start, stop], run: number): IBoxRow[] => {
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
    ...plan.doorways[side].flatMap(({ id: leader, station }) =>
      (
        [
          [leader, station, station + door.leaf],
          [`${leader}Follower`, station - door.leaf, station - 2 * door.leaf],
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
      ]),
    ),
  ];
}

/** The coupler at each end, and each truck's frame and bolster. */
function running(plan: IPlan): IBoxRow[] {
  const { truck, coupler, dark } = plan;
  return [
    ...ENDS.map((end): IBoxRow => ({
      id: `coupler-${end}`,
      size: [coupler.width, coupler.height, coupler.length + coupler.shank],
      on: {
        part: "cabin-floor",
        align: { y: "min", z: end > 0 ? "max" : "min" },
        offset: { z: end * coupler.length },
      },
      by: { y: "max", z: end > 0 ? "max" : "min" },
      ...dark,
    })),
    ...plan.trucks.flatMap(({ id, station }): IBoxRow[] => [
      {
        id: `${id}-frame`,
        size: [truck.width, truck.height, truck.length],
        on: { part: null, offset: { y: truck.foot, z: station } },
        by: { y: "min" },
        ...dark,
      },
      {
        id: `${id}-bolster`,
        size: [
          truck.width,
          plan.floor - plan.floorThickness - truck.foot - truck.height,
          truck.bolster,
        ],
        on: { part: `${id}-frame`, align: { y: "max" } },
        by: { y: "min" },
        ...dark,
      },
    ]),
  ];
}

/** Each truck's turn under the floor and its wheelsets' roll. */
function turns(plan: IPlan): IAutoMovieModelJoint<Affordance>[] {
  const { truck } = plan;
  return plan.bogies.flatMap((
    { id, station, axles },
  ): IAutoMovieModelJoint<Affordance>[] => {
    return [
      {
        id,
        kind: "hinge",
        at: {
          part: null,
          offset: { y: truck.foot + truck.height, z: station },
          facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
        },
        travel: truck.swing,
        reverse: truck.swing,
        carries: [`${id}-frame`, `${id}-bolster`],
        rides: null,
      },
      ...axles.map(
        (axle): IAutoMovieModelJoint<Affordance> => ({
          id: axle.id,
          kind: "hinge",
          endless: true,
          at: {
            part: null,
            offset: {
              y: truck.wheel,
              z: axle.station,
            },
            facing: { out: { x: 1, y: 0, z: 0 }, along: UP },
          },
          rollingRadius: truck.wheel,
          carries: [axle.part, ...axle.wheels],
          rides: id,
        }),
      ),
    ];
  });
}

/** The rows of seats, on the sides that each stretch of them has. */
function seats(plan: IPlan): RailBoxRow[] {
  const { seat } = plan;
  const base: IAutoMovieModelDeclaration.IArithmetic<RailDimension> = {
    operator: "-",
    left: { dimension: "seatHeight" },
    right: seat.pad,
  };
  const look = plan.cloth;
  const width: number = 2 * seat.width;
  return plan.rows.flatMap(({ station, count, side: only }, stretch) =>
    Array.from({ length: count }, (_, row) => row).flatMap((row: number) =>
      SIDES.flatMap(({ side: name, sign: side }): RailBoxRow[] => {
        if (only !== undefined && only !== name) return [];
        const key: string = `${stretch}-${row}-${side}`;
        const outer = side > 0 ? "max" : "min";
        return [
          {
            id: `seat-base-${key}`,
            size: [width, base, seat.depth],
            on: {
              part: `floor-edge-${name}`,
              align: { x: outer, y: "max" },
              offset: {
                x: -side * plan.wall,
                z: station + row * seat.pitch,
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

/** The wheelsets and the grab pole just inside each doorway. */
function bars(plan: IPlan): IBarRow[] {
  const { truck, pole, door, dark } = plan;
  const rail: number = 0.5 * truck.gauge;
  return [
    ...plan.bogies.flatMap(({ axles }) =>
      axles.flatMap(({ part: id, station, wheels }): IBarRow[] => {
        const place = { y: truck.wheel, z: station };
        return [
          {
            id,
            radius: truck.axle,
            from: { part: null, offset: { x: -rail, ...place } },
            to: { part: null, offset: { x: rail, ...place } },
            ...dark,
          },
          ...ENDS.map((side, index): IBarRow => {
            const face = (x: number) =>
              ({
                part: id,
                align: { y: side > 0 ? "max" : "min" },
                axes: "model",
                offset: { x },
              }) as const;
            return {
              id: wheels[index]!,
              radius: truck.wheel,
              from: face(-0.5 * truck.tread),
              to: face(0.5 * truck.tread),
              ...dark,
            };
          }),
        ];
      }),
    ),
    ...SIDES.flatMap(({ side, sign }) =>
      plan.doorways[side].map(({ id, station }): IBarRow => {
        const outer = sign > 0 ? "max" : "min";
        const at = {
          x: -pole.inboard * sign,
          z: station + door.leaf + pole.beyondDoor,
        };
        return {
          id: `grab-rail-${id}`,
          radius: 0.5 * pole.diameter,
          from: {
            part: `floor-edge-${side}`,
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
