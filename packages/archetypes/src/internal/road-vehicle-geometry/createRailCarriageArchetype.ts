import { axleStations } from "./axleStations";
import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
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
import { RAIL_CARRIAGE_BANDS } from "./RAIL_CARRIAGE_BANDS";
import { RAIL_CARRIAGE_BUILD } from "./RAIL_CARRIAGE_BUILD";
import { RAIL_CARRIAGE_COLORS } from "./RAIL_CARRIAGE_COLORS";
import { RAIL_CARRIAGE_UNITS } from "./RAIL_CARRIAGE_UNITS";
import { RAIL_DOOR_PAIRS } from "./RAIL_DOOR_PAIRS";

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

  const { parts, connections } = declareBoxes<RailDimension>([
    ...shell(plan),
    ...SIDES.flatMap(({ side, sign }) => flank(plan, side, sign)),
    ...running(plan),
  ]);
  const runs = bays(plan).map(declareBays);
  const fittings = params.standingFittings;
  const standing =
    fittings === undefined
      ? undefined
      : declareStandingRail({
          x: aisle,
          start: scaled<never>(-0.5, overhead.length),
          end: scaled<never>(0.5, overhead.length),
          height: sum<never>(plan.floor, overhead.height),
          ceiling: sum<never>(plan.floor, plan.ceiling),
          radius: scaled<never>(0.5, pole.diameter),
          fittings,
        });
  // The middle bay carries the public doorway contacts and, where fitted, the button.
  const entrance: IAutoMovieModelDeclaration.IGroup<RailDimension> = {
    index: "bay",
    count: { name: "platformBays", value: doorways.platform.length, least: 0, reason: "A flank can be plain." },
    atFirst: {
      groups: doorways.platform.map((principal, index) => {
        const middle = { dimension: "{bay.half}" } as const;
        return {
          index: "entrance",
          count: { name: "entrance", value: 1, least: 1, reason: "A doorway has one threshold." },
          enabled: {
            operator: ">",
            left: 1,
            right: {
              operator: "max",
              left: difference<"{bay.half}">(middle, index),
              right: difference<"{bay.half}">(index, middle),
            },
          },
          each: {
            ...(fittings && declareStopButton({
              part: `grab-rail-${principal.id}`,
              radius: scaled<never>(0.5, pole.diameter),
              out: -1,
              fittings,
            })),
            sites: touching([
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
                depth: scaled<never>(2, door.leaf),
              },
              {
                id: "doorway" as const,
                at: {
                  part: "floor-edge-platform",
                  align: { x: "max" as const, y: "max" as const },
                  offset: { z: principal.station },
                  facing: { out: UP, along: { x: 0, y: 0, z: -1 } },
                },
                width: scaled<never>(2, door.leaf),
                height: door.height,
              },
            ]),
          },
        };
      }),
    },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "railCarriage",
    name: "metro carriage",
    groups: [...seats(plan), entrance],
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
      ...declareBars<never>(bars(plan)),
      ...(standing?.parts ?? []),
    ],
    fits: [
      ...(standing?.fits ?? []),
      // An axle ends in the middles of its wheels and runs through the foot of its truck.
      ...bogies.flatMap(({ id, axles }) => [
        ...axles.map(({ part, wheels }) => ({
          parts: [part, ...wheels],
          depth: scaled<never>(0.5, plan.truck.tread),
        })),
        {
          parts: [`${id}-frame`, ...axles.map(({ part }) => part)],
          depth: larger(0, difference<never>(sum<never>(plan.truck.wheel, plan.truck.axle), plan.truck.foot)),
        },
      ]),
    ],
    connections: [
      ...connections,
      ...runs.flatMap((run) => run.connections),
      ...(standing?.connections ?? []),
    ],
    repeats: [
      ...SIDES.flatMap(({ side, sign }) =>
        (["sill", "lintel"] as const).map((strip) => ({
          parts: [`${strip}-${side}`],
          at: {
            part: strip === "sill" ? `floor-edge-${side}` : `header-${side}`,
            align: {
              x: sign > 0 ? "max" as const : "min" as const,
              y: strip === "sill" ? "max" as const : "min" as const,
            },
          },
          course: {
            type: "line" as const, along: "z" as const, align: "center" as const,
            length: scaled<never>(2, plan.end),
          },
          fill: { length: "depth" as const, exclude: plan.openings[side] },
        })),
      ),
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
      ...SIDES.flatMap(({ side }) =>
        doorways[side].flatMap(
          ({ id: leader }): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, never>[] =>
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
      ...(fittings === undefined && params.build?.doorways === undefined && {
        symmetries: sidesAlike(
          RAIL_DOOR_PAIRS,
          "x",
          plan.trucks.map(({ id }) => ({ of: id })),
        ),
      }),
      couplings: SIDES.flatMap(({ side }) =>
        doorways[side].map(({ id }) => geared<RailDimension>(`${id}Follower`, id)),
      ),
    },
    sites: touching([
      ...(standing?.sites ?? []),

      {
        id: "aisle",
        at: { part: "cabin-floor", align: { y: "max" } },
        width: scaled<never>(2, aisle),
        depth: scaled<never>(2, difference<never>(plan.end, plan.endWall)),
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
  station: IAutoMovieModelDeclaration.IExpression<never>;
  axles: IAxle[];
}

/** One wheelset: its joint, its station and the ids of its parts. */
interface IAxle {
  id: Affordance;
  station: IAutoMovieModelDeclaration.IExpression<never>;
  part: string;

  /** The wheels on the far side and on the platform side. */
  wheels: string[];
}

/** The trucks with every wheelset at its station. */
function bogiesOf({ trucks, truck }: Build): IBogie[] {
  return trucks.map(({ id, station, axles }) => {
    const places = axleStations(truck.wheelbase, axles);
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
        station: sum<never>(station, place),
        part: `${id}-axle-${index}`,
        wheels: ENDS.map((side) => `${id}-wheel-${index}-${side}`),
      })),
    };
  });
}

/** The build with the few places that several of its parts share. */
interface IPlan extends Build {
  /** Half the width over all. */
  half: IAutoMovieModelDeclaration.IExpression<never>;

  /** From the middle to an end wall's outer face. */
  end: IAutoMovieModelDeclaration.IExpression<never>;

  /** Half the aisle between the seats and the gangway at each end. */
  aisle: IAutoMovieModelDeclaration.IExpression<never>;

  /** Doorway edges along each flank. */
  openings: Readonly<Record<Side, NonNullable<IBaysRow["exclude"]>>>;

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
  const half = scaled<never>(0.5, build.width);
  const end = difference<never>(scaled<never>(0.5, build.length), build.coupler.length);
  const openings = (side: Side): NonNullable<IBaysRow["exclude"]> =>
    build.doorways[side].map(({ station }) => [
      difference<never>(station, door.leaf),
      sum<never>(station, door.leaf),
    ]);
  return {
    ...build,
    half,
    end,
    aisle: difference<never>(difference<never>(half, build.wall), scaled<never>(2, seat.width)),
    openings: { far: openings("far"), platform: openings("platform") },
    bogies: bogiesOf(build),
    steel: { color: colors.body, surface: "steel" },
    dark: { color: colors.under },
    glass: { color: colors.glass, density: build.glassDensity },
    cloth: { color: colors.seats },
  };
}

/** The floor, the roof and the end walls either side of each gangway. */
function shell(plan: IPlan): RailBoxRow[] {
  const { ceiling, steel } = plan;
  return [
    {
      id: "cabin-floor",
      size: [difference<never>(plan.width, scaled<never>(2, plan.threshold)), plan.floorThickness, scaled<never>(2, plan.end)],
      on: { part: null, offset: { y: plan.floor } },
      by: { y: "max" },
      ...plan.dark,
    },
    {
      id: "roof",
      size: [plan.width, difference<never>(difference<never>(plan.height, plan.floor), ceiling), scaled<never>(2, plan.end)],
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
        (side): RailBoxRow => ({
          id: `end-wall-${end}-${side}`,
          size: [difference<never>(plan.half, plan.aisle), ceiling, plan.endWall],
          on: {
            part: "cabin-floor",
            align: { y: "max", z: end > 0 ? "max" : "min" },
            offset: { x: scaled<never>(side, plan.half) },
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
  return SIDES.map(({ side, sign }) => ({
    id: `window-${side}`,
    x: sign > 0 ? difference<never>(plan.half, plan.wall) : scaled<never>(-1, plan.half),
    y: sum<never>(floor, window.sill),
    width: plan.wall,
    height: difference(difference<never>(plan.door.height, window.lintel), window.sill),
    length: scaled<never>(2, plan.end),
    exclude: plan.openings[side],
    most: window.pitch,
    post: window.post,
    frame: plan.steel,
    glass: plan.glass,
  }));
}

/** One side: its floor edge and header, and the walls between its doorways. */
function flank(
  plan: IPlan,
  side: Side,
  sign: -1 | 1,
): RailBoxRow[] {
  const { door, wall, window, steel } = plan;
  const outer = sign > 0 ? "max" : "min";
  const inner = sign > 0 ? "min" : "max";
  return [
    {
      id: `floor-edge-${side}`,
      size: [plan.threshold, plan.floorThickness, scaled<never>(2, plan.end)],
      on: { part: "cabin-floor", align: { x: outer, y: "max" } },
      by: { x: inner, y: "max" },
      ...steel,
    },
    {
      id: `header-${side}`,
      size: [wall, difference<never>(plan.ceiling, door.height), scaled<never>(2, plan.end)],
      on: { part: "roof", align: { x: outer, y: "min" } },
      by: { x: outer, y: "max" },
      ...steel,
    },
    {
      id: `sill-${side}`,
      size: [wall, window.sill, scaled<never>(2, plan.end)],
      on: { part: null },
      by: { x: outer, y: "min" },
      ...steel,
    },
    {
      id: `lintel-${side}`,
      size: [wall, window.lintel, scaled<never>(2, plan.end)],
      on: { part: null },
      by: { x: outer, y: "max" },
      ...steel,
    },
    // The leaves slide between the skin and a liner inside it.
    ...plan.doorways[side].flatMap(({ id: leader, station }) =>
      (
        [
          [leader, station, sum<never>(station, door.leaf)],
          [`${leader}Follower`, difference<never>(station, door.leaf), difference<never>(station, scaled<never>(2, door.leaf))],
        ] as const
      ).flatMap(([leaf, aft, pocket]): RailBoxRow[] => [
        {
          id: `${leaf}-lower`,
          size: [door.thickness, door.lower, door.leaf],
          on: {
            part: `floor-edge-${side}`,
            align: { x: outer, y: "max" },
            offset: { x: scaled<never>(scaled<never>(-1, door.inset), sign), z: aft },
          },
          by: { x: outer, y: "min", z: "min" },
          ...steel,
        },
        {
          id: `${leaf}-glass`,
          size: [door.thickness, difference<never>(difference<never>(door.height, door.lower), door.cap), door.leaf],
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
            offset: { x: scaled<never>(scaled<never>(-1, door.linerInset), sign), z: pocket },
          },
          by: { x: outer, y: "min", z: "min" },
          ...steel,
        },
      ]),
    ),
  ];
}

/** The coupler at each end, and each truck's frame and bolster. */
function running(plan: IPlan): RailBoxRow[] {
  const { truck, coupler, dark } = plan;
  return [
    ...ENDS.map((end): RailBoxRow => ({
      id: `coupler-${end}`,
      size: [coupler.width, coupler.height, sum<never>(coupler.length, coupler.shank)],
      on: {
        part: "cabin-floor",
        align: { y: "min", z: end > 0 ? "max" : "min" },
        offset: { z: scaled<never>(end, coupler.length) },
      },
      by: { y: "max", z: end > 0 ? "max" : "min" },
      ...dark,
    })),
    ...plan.trucks.flatMap(({ id, station }): RailBoxRow[] => [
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
          difference<never>(difference<never>(difference<never>(plan.floor, plan.floorThickness), truck.foot), truck.height),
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
function turns(plan: IPlan): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, never>[] {
  const { truck } = plan;
  return plan.bogies.flatMap((
    { id, station, axles },
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, never>[] => {
    return [
      {
        id,
        kind: "hinge",
        at: {
          part: null,
          offset: { y: sum<never>(truck.foot, truck.height), z: station },
          facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
        },
        travel: truck.swing,
        reverse: truck.swing,
        carries: [`${id}-frame`, `${id}-bolster`],
        rides: null,
      },
      ...axles.map(
        (axle): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, never> => ({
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
function seats(plan: IPlan): IAutoMovieModelDeclaration.IGroup<RailDimension>[] {
  type Scoped = RailDimension | IAutoMovieCountedGroup.Index;
  const { seat } = plan;
  const base: IAutoMovieModelDeclaration.IArithmetic<RailDimension> = {
    operator: "-",
    left: { dimension: "seatHeight" },
    right: seat.pad,
  };
  const look = plan.cloth;
  const width = scaled<never>(2, seat.width);
  // Fall back through earlier stretches until the compiler finds a far-side row.
  let occupied: IAutoMovieModelDeclaration.IGroup<RailDimension>[] = [];
  plan.rows.forEach(({ count, side }, stretch) => {
    if (side === "platform") return;
    occupied = [{
      index: `aisleSeat${stretch}`,
      count: { name: `rows${stretch}`, value: count, least: 0, reason: "A stretch can be without seats." },
      atFirst: {
        sites: touching([
          sitting({
            // The far side's aisle seat.
            id: "seat" as const,
            at: {
              part: `seat-pad-${stretch}-0--1`,
              align: { x: "max" as const, y: "max" as const, z: "max" as const },
              offset: { x: scaled<never>(-0.5, seat.width) },
            },
            width: seat.width,
            depth: seat.depth,
          }),
        ]),
      },
      empty: { groups: occupied },
    }];
  });
  const rows = plan.rows.map(({ station, count, side: only }, stretch) => ({
    index: "row",
    count: { name: `rows${stretch}`, value: count, least: 0, reason: "A stretch can be without seats." },
    each: declareBoxes<Scoped>(
      SIDES.flatMap(({ side: name, sign: side }): IAutoMovieModelDeclaration.IBind<IBoxRow, Scoped>[] => {
        if (only !== undefined && only !== name) return [];
        const key: string = `${stretch}-{row}-${side}`;
        const outer = side > 0 ? "max" : "min";
        return [
          {
            id: `seat-base-${key}`,
            size: [width, base, seat.depth],
            on: {
              part: `floor-edge-${name}`,
              align: { x: outer, y: "max" },
              offset: {
                x: scaled<never>(-side, plan.wall),
                z: sum<Scoped>(station, scaled<Scoped>({ dimension: "{row}" }, seat.pitch)),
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
  }));
  return [...rows, ...occupied];
}

/** The wheelsets and the grab pole just inside each doorway. */
function bars(plan: IPlan): IAutoMovieModelDeclaration.IBind<IBarRow, never>[] {
  const { truck, pole, door, dark } = plan;
  const rail = scaled<never>(0.5, truck.gauge);
  return [
    ...plan.bogies.flatMap(({ axles }) =>
      axles.flatMap(({ part: id, station, wheels }): IAutoMovieModelDeclaration.IBind<IBarRow, never>[] => {
        const place = { y: truck.wheel, z: station };
        return [
          {
            id,
            radius: truck.axle,
            from: { part: null, offset: { x: scaled<never>(-1, rail), ...place } },
            to: { part: null, offset: { x: rail, ...place } },
            ...dark,
          },
          ...ENDS.map((side, index): IAutoMovieModelDeclaration.IBind<IBarRow, never> => {
            const face = (x: IAutoMovieModelDeclaration.IExpression<never>) =>
              ({
                part: id,
                align: { y: side > 0 ? "max" : "min" },
                axes: "model",
                offset: { x },
              }) as const;
            return {
              id: wheels[index]!,
              radius: truck.wheel,
              from: face(scaled<never>(-0.5, truck.tread)),
              to: face(scaled<never>(0.5, truck.tread)),
              ...dark,
            };
          }),
        ];
      }),
    ),
    ...SIDES.flatMap(({ side, sign }) =>
      plan.doorways[side].map(({ id, station }): IAutoMovieModelDeclaration.IBind<IBarRow, never> => {
        const outer = sign > 0 ? "max" : "min";
        const at = {
          x: scaled<never>(scaled<never>(-1, pole.inboard), sign),
          z: sum<never>(sum<never>(station, door.leaf), pole.beyondDoor),
        };
        return {
          id: `grab-rail-${id}`,
          radius: scaled<never>(0.5, pole.diameter),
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
