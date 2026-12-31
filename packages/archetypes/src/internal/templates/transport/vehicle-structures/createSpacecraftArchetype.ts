import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSpacecraft } from "../../../../templates/vehicles/AutoMovieArchetypeSpacecraft";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import type { IBarRow } from "./IBarRow";
import type { IBoxRow } from "./IBoxRow";
import { SPACECRAFT_BANDS } from "./SPACECRAFT_BANDS";
import { SPACECRAFT_BUILD } from "./SPACECRAFT_BUILD";
import { SPACECRAFT_COLORS } from "./SPACECRAFT_COLORS";
import { SPACECRAFT_UNITS } from "./SPACECRAFT_UNITS";
import { declareBars } from "./declareBars";
import { declareBoxes } from "./declareBoxes";

type Dimension = AutoMovieArchetypeSpacecraft.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dimension>;

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };

/** A civilian spacecraft set with a cabin, a rear hatch and a crew station. */
export function createSpacecraftArchetype(
  params: AutoMovieArchetypeSpacecraft.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpacecraft.Affordance,
  AutoMovieArchetypeSpacecraft.Dimension
> {
  const { location, id, sizes, walkway, engines, build: own, colors: painted, ...fixed } = params;
  const build: AutoMovieArchetypeSpacecraft.IBuild = {
    ...SPACECRAFT_BUILD,
    ...own,
  };
  const { skin, nose: snout, hatch, handrail, grip, seat, controls, engine } = build;
  const { console: desk } = build;
  const colors = { ...SPACECRAFT_COLORS, ...painted };
  const handrails = [
    { rail: "aftHandrail", setback: handrail.aft },
    { rail: "forwardHandrail", setback: handrail.forward },
  ] as const;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const cabinHeight = { dimension: "cabinHeight" } as const;
  const hatchWidth = { dimension: "hatchWidth" } as const;
  const hatchHeight = { dimension: "hatchHeight" } as const;
  const walkwayLength = { dimension: "walkwayLength" } as const;
  const cabin: Bind<number> = scaled(difference<never>(1, snout.length), length);
  const noseWidth: Bind<number> = scaled(snout.width, width);
  const sill: Bind<number> = scaled(snout.sill, cabinHeight);
  const windscreen: Bind<number> = scaled(snout.windscreen, cabinHeight);
  const half: Bind<number> = { operator: "*", left: 0.5, right: width };
  // The furniture keeps the line from the hatch to the crew station clear.
  const station: Bind<number> = difference(half, seat.fromSide);
  const stern: Bind<number> = { operator: "*", left: -0.5, right: length };

  const boxes: Bind<IBoxRow>[] = [
    {
      id: "cabin-deck",
      size: [width, skin, cabin],
      on: { part: null, offset: { z: stern } },
      by: { y: "max", z: "min" },
      color: colors.deck,
    },
    {
      id: "cabin-port",
      size: [skin, cabinHeight, cabin],
      on: { part: "cabin-deck", align: { x: "max", y: "max" } },
      by: { x: "max", y: "min" },
      color: colors.hull,
    },
    {
      id: "cabin-starboard",
      size: [skin, cabinHeight, cabin],
      on: { part: "cabin-deck", align: { x: "min", y: "max" } },
      by: { x: "min", y: "min" },
      color: colors.hull,
    },
    {
      id: "cabin-roof",
      size: [width, skin, cabin],
      on: { part: "cabin-port", align: { x: "max", y: "max" } },
      by: { x: "max", y: "min" },
      color: colors.hull,
    },
    {
      id: "nose-sill",
      size: [noseWidth, sill, skin],
      on: { part: null, offset: { z: { operator: "*", left: 0.5, right: length } } },
      by: { y: "min", z: "max" },
      color: colors.hull,
    },
    {
      id: "windscreen",
      size: [noseWidth, windscreen, skin],
      on: { part: "nose-sill", align: { y: "max" } },
      by: { y: "min" },
      color: colors.glass,
    },
    {
      id: "nose-brow",
      size: [
        noseWidth,
        { operator: "-", left: { operator: "-", left: cabinHeight, right: sill }, right: windscreen },
        skin,
      ],
      on: { part: "windscreen", align: { y: "max" } },
      by: { y: "min" },
      color: colors.hull,
    },
    ...(
      [
        ["rear-starboard", "cabin-starboard", "max", "min"],
        ["rear-port", "cabin-port", "min", "max"],
      ] as const
    ).map(
      ([jamb, wall, inner, outer]): Bind<IBoxRow> => ({
        id: jamb,
        size: [
          { operator: "-", left: { operator: "-", left: half, right: { operator: "*", left: 0.5, right: hatchWidth } }, right: skin },
          cabinHeight,
          skin,
        ],
        on: { part: wall, align: { x: inner, y: "min", z: "min" } },
        by: { x: outer, y: "min", z: "min" },
        color: colors.hull,
      }),
    ),
    {
      id: "rear-lintel",
      size: [
        hatchWidth,
        { operator: "-", left: cabinHeight, right: hatchHeight },
        skin,
      ],
      on: { part: "rear-port", align: { x: "min", y: "max" } },
      by: { x: "max", y: "max" },
      color: colors.hull,
    },
    // The leaf closes on the wall's outer face, so it swings clear of the jambs.
    {
      id: "hatch-leaf",
      size: [hatchWidth, hatchHeight, skin],
      on: { part: "rear-port", align: { x: "min", y: "min", z: "min" } },
      by: { x: "max", y: "min", z: "max" },
      color: colors.hatch,
    },
    ...(
      [
        ["hatch-grip-bottom", -1],
        ["hatch-grip-top", 1],
      ] as const
    ).map(
      ([bracket, end]): Bind<IBoxRow> => ({
        id: bracket,
        size: [scaled<never>(2, grip), scaled<never>(2, grip), scaled<never>(2, grip)],
        on: {
          part: "hatch-leaf",
          align: { x: "max", y: "min", z: "min" },
          offset: { x: scaled<never>(-1, hatch.gripInset), y: sum<never>(hatch.gripHeight, scaled<never>(0.5, scaled<never>(end, hatch.grip))) },
        },
        by: { z: "max" },
        color: colors.glass,
      }),
    ),
    ...(walkway === false
      ? []
      : [
          {
            id: "walkway",
            size: [hatchWidth, skin, walkwayLength],
            on: { part: "cabin-deck", align: { y: "max", z: "min" } },
            by: { y: "max", z: "max" },
            color: colors.deck,
          } satisfies Bind<IBoxRow>,
        ]),
    {
      id: "seat-pan",
      size: [seat.width, skin, seat.depth],
      on: {
        part: "cabin-deck",
        align: { y: "max", z: "max" },
        offset: { x: station, y: seat.height, z: scaled<never>(-1, seat.behindNose) },
      },
      by: { y: "max", z: "max" },
      color: colors.glass,
    },
    {
      id: "seat-base",
      size: [seat.base, difference<never>(seat.height, skin), seat.base],
      on: { part: "seat-pan", align: { y: "min" } },
      by: { y: "max" },
      color: colors.deck,
    },
    {
      id: "seat-back",
      size: [seat.width, seat.back, skin],
      on: { part: "seat-pan", align: { y: "max", z: "min" } },
      by: { y: "min", z: "min" },
      color: colors.glass,
    },
    {
      id: "console-top",
      size: [desk.width, skin, desk.depth],
      on: {
        part: "cabin-deck",
        align: { y: "max", z: "max" },
        offset: { x: station, y: desk.height, z: desk.ahead },
      },
      by: { y: "max" },
      color: colors.glass,
    },
    {
      id: "console-base",
      size: [desk.base, difference<never>(desk.height, skin), desk.base],
      on: { part: "console-top", align: { y: "min" } },
      by: { y: "max" },
      color: colors.deck,
    },
    ...handrails.flatMap(({ rail, setback }): Bind<IBoxRow>[] =>
      (
        [
          ["aft", -1],
          ["forward", 1],
        ] as const
      ).map(
        ([end, sign]): Bind<IBoxRow> => ({
          id: `${rail}-${end}-bracket`,
          size: [handrail.standoff, scaled<never>(2, grip), scaled<never>(2, grip)],
          on: {
            part: "cabin-starboard",
            align: { x: "max", y: "min", z: "min" },
            offset: { y: handrail.height, z: sum<never>(setback, scaled<never>(0.5, scaled<never>(sign, handrail.length))) },
          },
          by: { x: "min" },
          color: colors.rails,
        }),
      ),
    ),
  ];
  /** A place over the console, aside from its middle and above its top. */
  const over = (aside: Bind<number>, y: Bind<number>) => ({
    part: "console-top",
    align: { y: "max" as const },
    offset: { x: aside, y, z: scaled<never>(-1, controls.aft) },
  });
  // The seated crew faces the nose, so the right hand lies toward starboard.
  const right = scaled<never>(-0.5, controls.apart);
  const left = scaled<never>(0.5, controls.apart);
  const neck = difference<never>(controls.length, controls.grip);
  const bars: Bind<IBarRow>[] = [
    {
      id: "attitude-stem",
      radius: scaled<never>(0.5, controls.radius),
      from: over(right, 0),
      to: over(right, neck),
      color: colors.deck,
    },
    {
      id: "attitude-stick",
      radius: controls.radius,
      from: over(right, neck),
      to: over(right, controls.length),
      color: colors.glass,
    },
    {
      id: "thrust-stem",
      radius: scaled<never>(0.5, controls.radius),
      from: over(left, 0),
      to: over(left, neck),
      color: colors.deck,
    },
    {
      id: "thrust-lever",
      radius: controls.radius,
      from: over(left, neck),
      to: over(left, controls.length),
      color: colors.glass,
    },
    {
      id: "hatch-grip",
      radius: grip,
      from: { part: "hatch-grip-bottom", align: { z: "min" } },
      to: { part: "hatch-grip-top", align: { z: "min" } },
      color: colors.glass,
    },
    ...handrails.map(
      ({ rail }): Bind<IBarRow> => ({
        id: rail,
        radius: grip,
        from: { part: `${rail}-aft-bracket`, align: { x: "max" } },
        to: { part: `${rail}-forward-bracket`, align: { x: "max" } },
        color: colors.rails,
      }),
    ),
  ];
  // Each nose panel runs from its edges at the cabin to its edges at the
  // windscreen.
  const tip: Bind<number> = { operator: "*", left: 0.5, right: noseWidth };
  const port: Bind<number> = { operator: "*", left: -1, right: half };
  const tipPort: Bind<number> = { operator: "*", left: -1, right: tip };
  const walls = { low: 0, high: cabinHeight, color: colors.hull } as const;
  const ahead: Bind<number> = { operator: "-", left: length, right: cabin };
  const nose = [
    {
      id: "nose-deck",
      cabin: [port, half],
      tip: [tipPort, tip],
      low: scaled<never>(-1, skin),
      high: 0,
      color: colors.deck,
    },
    {
      id: "nose-roof",
      cabin: [port, half],
      tip: [tipPort, tip],
      low: cabinHeight,
      high: { operator: "+", left: cabinHeight, right: skin },
      color: colors.hull,
    },
    {
      id: "nose-port",
      cabin: [{ operator: "-", left: half, right: skin }, half],
      tip: [{ operator: "-", left: tip, right: skin }, tip],
      ...walls,
    },
    {
      id: "nose-starboard",
      cabin: [port, { operator: "-", left: skin, right: half }],
      tip: [tipPort, { operator: "-", left: skin, right: tip }],
      ...walls,
    },
  ] as const;
  const placed = declareBoxes<Dimension>(boxes);
  // A bell stands on the middle of each jamb, clear of the open hatch.
  const bells = (engines === true ? ([["port", 0.5], ["starboard", -0.5]] as const) : []).map(
    ([side, share]) => ({
      id: `engine-${side}`,
      x: scaled<Dimension>(
        share,
        sum<Dimension>(
          difference<Dimension>(half, skin),
          scaled(0.5, hatchWidth),
        ),
      ),
    }),
  );
  return {
    type: "model",
    id: id ?? "spacecraft",
    location,
    name: "spacecraft",
    draw: {
      family: "spacecraft",
      units: SPACECRAFT_UNITS,
      seed,
      fixed,
      choices: {
        sizes: specimenChoice<Dimension>(
          sizes,
          SPACECRAFT_BANDS,
          SPACECRAFT_UNITS,
        ),
      },
      constraints: [
        {
          terms: { cabinHeight: 1, hatchHeight: -1 },
          minimum: 0,
          reason: "The hatch is no higher than the cabin.",
        },
        {
          terms: { width: 1, hatchWidth: -1 },
          minimum: scaled<never>(2, skin),
          reason: "The hatch lies between the side walls.",
        },
      ],
    },
    parts: [
      ...placed.parts,
      ...nose.map(
        ({ id: panel, cabin: near, tip: far, low, high, color }) =>
          ({
            id: panel,
            shape: {
              type: "convex",
              points: [low, high].flatMap((y) => [
                ...near.map((x) => ({ x, y, z: 0 })),
                ...far.map((x) => ({ x, y, z: ahead })),
              ]),
            },
            color,
          }) satisfies Bind<IAutoMovieModelElement>,
      ),
      ...declareBars<Dimension>(bars),
      ...bells.map(
        ({ id: bell }) =>
          ({
            id: bell,
            shape: {
              type: "tube",
              stations: [
                { y: 0, outer: engine.throat, inner: difference<never>(engine.throat, engine.wall) },
                { y: engine.length, outer: engine.mouth, inner: difference<never>(engine.mouth, engine.wall) },
              ],
            },
            color: colors.deck,
          }) satisfies Bind<IAutoMovieModelElement>,
      ),
    ],
    fits: [
      {
        parts: ["nose-port", "nose-starboard", "nose-sill", "windscreen", "nose-brow"],
        depth: scaled<never>(0.5, skin),
      },
      {
        parts: ["hatch-grip", "hatch-grip-bottom", "hatch-grip-top"],
        depth: grip,
      },
      ...handrails.map(({ rail }) => ({
        parts: [rail, `${rail}-aft-bracket`, `${rail}-forward-bracket`],
        depth: grip,
      })),
    ],
    connections: [
      ...placed.connections,
      ...nose.map(({ id: panel }) => ({
        parent: { part: "cabin-deck", align: { y: "max" as const, z: "max" as const } },
        child: { part: panel },
      })),
      ...bells.map(({ id: bell, x }) => ({
        parent: {
          part: null,
          offset: { x, y: engine.height, z: stern },
          turn: { x: -90 },
        },
        child: { part: bell, align: { y: "min" as const } },
      })),
    ],
    relations: bells.map(({ id: bell }) => ({
      type: "apart" as const,
      things: ["hatch-leaf", "hatch-grip", "hatch-grip-bottom", "hatch-grip-top"],
      from: [bell],
    })),
    joints: [
      {
        id: "boardingHatch",
        kind: "hinge",
        at: {
          part: "rear-starboard",
          align: { x: "max", y: "min", z: "min" },
          offset: { y: { operator: "*", left: 0.5, right: hatchHeight } },
        },
        travel: hatch.swing,
        carries: [
          "hatch-leaf",
          "hatch-grip",
          "hatch-grip-bottom",
          "hatch-grip-top",
        ],
      },
      {
        id: "attitudePitch",
        kind: "hinge",
        at: {
          ...over(right, 0),
          facing: { out: { x: 1, y: 0, z: 0 }, along: UP },
        },
        travel: controls.tilt,
        reverse: controls.tilt,
        carries: ["attitude-stem"],
        rides: null,
      },
      {
        id: "attitudeRoll",
        kind: "hinge",
        at: { ...over(right, 0), facing: { out: { x: 0, y: 0, z: -1 }, along: UP } },
        travel: controls.tilt,
        reverse: controls.tilt,
        carries: ["attitude-stick"],
        rides: "attitudePitch",
      },
      {
        id: "thrust",
        kind: "slider",
        at: { ...over(left, 0), facing: { out: UP, along: AHEAD } },
        travel: controls.slide,
        reverse: controls.slide,
        carries: ["thrust-stem", "thrust-lever"],
        rides: null,
      },
    ],
    sites: touching([
      ...(
        [
          ["attitudeGrip", "attitude-stick"],
          ["thrustGrip", "thrust-lever"],
        ] as const
      ).map(([control, part]) => ({
        id: control,
        symmetry: "round" as const,
        at: {
          part,
          axes: "model" as const,
          facing: { out: { x: 0, y: 0, z: -1 }, along: UP },
        },
        aperture: scaled<never>(2, controls.radius),
        length: controls.grip,
      })),
      ...handrails.map(({ rail }) => ({
        id: rail,
        symmetry: "round" as const,
        at: {
          part: rail,
          axes: "model" as const,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: scaled<never>(2, grip),
        length: handrail.length,
      })),
      ...(walkway === false
        ? []
        : [
            {
              id: "boardingWalkway" as const,
              at: { part: "walkway", align: { y: "max" as const } },
              width: hatchWidth,
              depth: walkwayLength,
            },
          ]),
      {
        id: "boardingMouth",
        at: { part: null, offset: { z: stern } },
        width: hatchWidth,
        height: hatchHeight,
      },
      {
        id: "boardingGrip",
        symmetry: "none",
        at: {
          part: "hatch-grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: scaled<never>(2, grip),
        length: hatch.grip,
      },
      {
        id: "cabinTop",
        at: { part: "cabin-deck", align: { y: "max" } },
        width: hatchWidth,
        depth: cabin,
      },
      sitting({
        id: "crewSeat",
        at: { part: "seat-pan", align: { y: "max", z: "max" } },
        width: seat.width,
        depth: seat.depth,
      }),
      {
        id: "controlConsole",
        at: { part: "console-top", align: { y: "max" } },
        width: desk.width,
        depth: desk.depth,
      },
    ]),
    physics: { density: build.density, material: "aluminium" },
  };
}
