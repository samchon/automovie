import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeSpacecraft } from "../../vehicles/air/AutoMovieArchetypeSpacecraft";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IBarRow } from "./IBarRow";
import type { IBoxRow } from "./IBoxRow";
import { SPACECRAFT_ALUMINIUM_DENSITY } from "./SPACECRAFT_ALUMINIUM_DENSITY";
import { SPACECRAFT_BANDS } from "./SPACECRAFT_BANDS";
import { SPACECRAFT_PANEL } from "./SPACECRAFT_PANEL";
import { SPACECRAFT_UNITS } from "./SPACECRAFT_UNITS";
import { declareBars } from "./declareBars";
import { declareBoxes } from "./declareBoxes";

const HULL: string = "#aab6bb";
const DECK: string = "#64717a";
const HATCH: string = "#d18a47";
const GLAZING: string = "#284955";
const RAIL: string = "#dfb144";

/** The grips' radius, and the hatch grip's and the handrails' lengths, metres. */
const GRIP: number = 0.016;
const HATCH_GRIP: number = 0.18;
const HANDRAIL: number = 0.32;

/** The grab rails on the starboard wall and how far each stands from the rear, metres. */
const HANDRAILS = [
  { rail: "aftHandrail", setback: 1.2 },
  { rail: "forwardHandrail", setback: 3.6 },
] as const;

/** The crew seat's and the console's sizes, metres. */
const SEAT = { height: 0.46, width: 0.52, depth: 0.48, back: 0.5 } as const;
const CONSOLE = { height: 0.86, width: 0.72, depth: 0.44 } as const;

/** A civilian spacecraft set with a cabin, a rear hatch and a crew station. */
export function createSpacecraftArchetype(
  params: AutoMovieArchetypeSpacecraft.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSpacecraft.Affordance,
  AutoMovieArchetypeSpacecraft.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSpacecraft.Dimension
  >({
    family: "spacecraft",
    units: SPACECRAFT_UNITS,
    seed,
    fixed: params,
    bands: SPACECRAFT_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSpacecraft(dimensions.value, params.id),
  );
}

function declareSpacecraft(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeSpacecraft.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSpacecraft.Affordance,
  AutoMovieArchetypeSpacecraft.Dimension
> {
  const { length, width, cabinHeight, hatchWidth, hatchHeight, walkwayLength } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeSpacecraft.DrawnDimension, number>
    >;
  // The nose tapers over the front 30 percent to 60 percent of the width.
  const cabin: number = sumArchetypeTerms([0.7, length]);
  const shoulder: number = sumArchetypeTerms([0.2, length]);
  const noseWidth: number = sumArchetypeTerms([0.6, width]);
  const sill: number = sumArchetypeTerms([0.48, cabinHeight]);
  const windscreen: number = sumArchetypeTerms([0.36, cabinHeight]);
  const half: number = sumArchetypeTerms([0.5, width]);
  // The furniture keeps the line from the hatch to the crew station clear.
  const station: number = sumArchetypeTerms([1, half], [-0.6]);
  const stern: number = sumArchetypeTerms([-0.5, length]);

  const boxes: IBoxRow[] = [
    {
      id: "cabin-deck",
      size: [width, SPACECRAFT_PANEL, cabin],
      on: { part: null, offset: { z: stern } },
      by: { y: "max", z: "min" },
      color: DECK,
    },
    {
      id: "cabin-port",
      size: [SPACECRAFT_PANEL, cabinHeight, cabin],
      on: { part: "cabin-deck", align: { x: "max", y: "max" } },
      by: { x: "max", y: "min" },
      color: HULL,
    },
    {
      id: "cabin-starboard",
      size: [SPACECRAFT_PANEL, cabinHeight, cabin],
      on: { part: "cabin-deck", align: { x: "min", y: "max" } },
      by: { x: "min", y: "min" },
      color: HULL,
    },
    {
      id: "cabin-roof",
      size: [width, SPACECRAFT_PANEL, cabin],
      on: { part: "cabin-port", align: { x: "max", y: "max" } },
      by: { x: "max", y: "min" },
      color: HULL,
    },
    {
      id: "nose-sill",
      size: [noseWidth, sill, SPACECRAFT_PANEL],
      on: { part: null, offset: { z: sumArchetypeTerms([0.5, length]) } },
      by: { y: "min", z: "max" },
      color: HULL,
    },
    {
      id: "windscreen",
      size: [noseWidth, windscreen, SPACECRAFT_PANEL],
      on: { part: "nose-sill", align: { y: "max" } },
      by: { y: "min" },
      color: GLAZING,
    },
    {
      id: "nose-brow",
      size: [
        noseWidth,
        sumArchetypeTerms([1, cabinHeight], [-1, sill], [-1, windscreen]),
        SPACECRAFT_PANEL,
      ],
      on: { part: "windscreen", align: { y: "max" } },
      by: { y: "min" },
      color: HULL,
    },
    ...(
      [
        ["rear-starboard", "cabin-starboard", "max", "min"],
        ["rear-port", "cabin-port", "min", "max"],
      ] as const
    ).map(
      ([jamb, wall, inner, outer]): IBoxRow => ({
        id: jamb,
        size: [
          sumArchetypeTerms(
            [0.5, width],
            [-0.5, hatchWidth],
            [-SPACECRAFT_PANEL],
          ),
          cabinHeight,
          SPACECRAFT_PANEL,
        ],
        on: { part: wall, align: { x: inner, y: "min", z: "min" } },
        by: { x: outer, y: "min", z: "min" },
        color: HULL,
      }),
    ),
    {
      id: "rear-lintel",
      size: [
        hatchWidth,
        sumArchetypeTerms([1, cabinHeight], [-1, hatchHeight]),
        SPACECRAFT_PANEL,
      ],
      on: { part: "rear-port", align: { x: "min", y: "max" } },
      by: { x: "max", y: "max" },
      color: HULL,
    },
    // The leaf closes on the wall's outer face, so it swings clear of the jambs.
    {
      id: "hatch-leaf",
      size: [hatchWidth, hatchHeight, SPACECRAFT_PANEL],
      on: { part: "rear-port", align: { x: "min", y: "min", z: "min" } },
      by: { x: "max", y: "min", z: "max" },
      color: HATCH,
    },
    ...(
      [
        ["hatch-grip-bottom", -1],
        ["hatch-grip-top", 1],
      ] as const
    ).map(
      ([bracket, end]): IBoxRow => ({
        id: bracket,
        size: [2 * GRIP, 2 * GRIP, 2 * GRIP],
        on: {
          part: "hatch-leaf",
          align: { x: "max", y: "min", z: "min" },
          offset: { x: -0.15, y: 1.03 + (end * HATCH_GRIP) / 2 },
        },
        by: { z: "max" },
        color: GLAZING,
      }),
    ),
    {
      id: "walkway",
      size: [hatchWidth, SPACECRAFT_PANEL, walkwayLength],
      on: { part: "cabin-deck", align: { y: "max", z: "min" } },
      by: { y: "max", z: "max" },
      color: DECK,
    },
    {
      id: "seat-pan",
      size: [SEAT.width, SPACECRAFT_PANEL, SEAT.depth],
      on: {
        part: null,
        offset: {
          x: station,
          y: SEAT.height,
          z: sumArchetypeTerms([1, shoulder], [-0.64]),
        },
      },
      by: { y: "max", z: "max" },
      color: GLAZING,
    },
    {
      id: "seat-base",
      size: [0.24, SEAT.height - SPACECRAFT_PANEL, 0.24],
      on: { part: "seat-pan", align: { y: "min" } },
      by: { y: "max" },
      color: DECK,
    },
    {
      id: "seat-back",
      size: [SEAT.width, SEAT.back, SPACECRAFT_PANEL],
      on: { part: "seat-pan", align: { y: "max", z: "min" } },
      by: { y: "min", z: "min" },
      color: GLAZING,
    },
    {
      id: "console-top",
      size: [CONSOLE.width, SPACECRAFT_PANEL, CONSOLE.depth],
      on: {
        part: null,
        offset: {
          x: station,
          y: CONSOLE.height,
          z: sumArchetypeTerms([1, shoulder], [0.02]),
        },
      },
      by: { y: "max" },
      color: GLAZING,
    },
    {
      id: "console-base",
      size: [0.24, CONSOLE.height - SPACECRAFT_PANEL, 0.24],
      on: { part: "console-top", align: { y: "min" } },
      by: { y: "max" },
      color: DECK,
    },
    ...HANDRAILS.flatMap(({ rail, setback }): IBoxRow[] =>
      (
        [
          ["aft", -1],
          ["forward", 1],
        ] as const
      ).map(
        ([end, sign]): IBoxRow => ({
          id: `${rail}-${end}-bracket`,
          size: [0.1, 2 * GRIP, 2 * GRIP],
          on: {
            part: "cabin-starboard",
            align: { x: "max", y: "min", z: "min" },
            offset: { y: 1.63, z: setback + (sign * HANDRAIL) / 2 },
          },
          by: { x: "min" },
          color: RAIL,
        }),
      ),
    ),
  ];
  const bars: IBarRow[] = [
    {
      id: "hatch-grip",
      radius: GRIP,
      from: { part: "hatch-grip-bottom", align: { z: "min" } },
      to: { part: "hatch-grip-top", align: { z: "min" } },
      color: GLAZING,
    },
    ...HANDRAILS.map(
      ({ rail }): IBarRow => ({
        id: rail,
        radius: GRIP,
        from: { part: `${rail}-aft-bracket`, align: { x: "max" } },
        to: { part: `${rail}-forward-bracket`, align: { x: "max" } },
        color: RAIL,
      }),
    ),
  ];
  // Each nose panel runs from its edges at the cabin to its edges at the
  // windscreen.
  const tip: number = sumArchetypeTerms([0.5, noseWidth]);
  const port: number = sumArchetypeTerms([-1, half]);
  const tipPort: number = sumArchetypeTerms([-1, tip]);
  const walls = { low: 0, high: cabinHeight, color: HULL } as const;
  const ahead: number = sumArchetypeTerms([1, length], [-1, cabin]);
  const nose = [
    {
      id: "nose-deck",
      cabin: [port, half],
      tip: [tipPort, tip],
      low: -SPACECRAFT_PANEL,
      high: 0,
      color: DECK,
    },
    {
      id: "nose-roof",
      cabin: [port, half],
      tip: [tipPort, tip],
      low: cabinHeight,
      high: sumArchetypeTerms([1, cabinHeight], [SPACECRAFT_PANEL]),
      color: HULL,
    },
    {
      id: "nose-port",
      cabin: [sumArchetypeTerms([1, half], [-SPACECRAFT_PANEL]), half],
      tip: [sumArchetypeTerms([1, tip], [-SPACECRAFT_PANEL]), tip],
      ...walls,
    },
    {
      id: "nose-starboard",
      cabin: [port, sumArchetypeTerms([SPACECRAFT_PANEL], [-1, half])],
      tip: [tipPort, sumArchetypeTerms([SPACECRAFT_PANEL], [-1, tip])],
      ...walls,
    },
  ];
  const placed = declareBoxes(boxes);
  return {
    id,
    name: "spacecraft",
    dimensions,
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
          }) satisfies IAutoMovieModelElement,
      ),
      ...declareBars(bars),
    ],
    connections: [
      ...placed.connections,
      ...nose.map(({ id: panel }) => ({
        parent: { part: null, offset: { z: shoulder } },
        child: { part: panel },
      })),
    ],
    joints: [
      {
        id: "boardingHatch",
        kind: "hinge",
        at: {
          part: "rear-starboard",
          align: { x: "max", y: "min", z: "min" },
          offset: { y: sumArchetypeTerms([0.5, hatchHeight]) },
        },
        travel: 90,
        carries: [
          "hatch-leaf",
          "hatch-grip",
          "hatch-grip-bottom",
          "hatch-grip-top",
        ],
      },
    ],
    sites: [
      ...HANDRAILS.map(({ rail }) => ({
        id: rail,
        kind: "bar" as const,
        symmetry: "round" as const,
        at: {
          part: rail,
          axes: "model" as const,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power" as const,
        aperture: 2 * GRIP,
        length: HANDRAIL,
      })),
      {
        id: "boardingWalkway",
        kind: "surface",
        at: { part: "walkway", align: { y: "max" } },
        width: hatchWidth,
        depth: walkwayLength,
      },
      {
        id: "boardingOpening",
        kind: "aperture",
        at: { part: null, offset: { z: stern } },
        width: hatchWidth,
        height: hatchHeight,
      },
      {
        id: "boardingHandle",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "hatch-grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: 2 * GRIP,
        length: HATCH_GRIP,
      },
      {
        id: "cabinFloor",
        kind: "surface",
        at: { part: "cabin-deck", align: { y: "max" } },
        width: hatchWidth,
        depth: cabin,
      },
      {
        id: "crewSeat",
        kind: "seat",
        at: { part: "seat-pan", align: { y: "max", z: "max" } },
        width: SEAT.width,
        depth: SEAT.depth,
        back: SEAT.back,
      },
      {
        id: "controlConsole",
        kind: "surface",
        at: { part: "console-top", align: { y: "max" } },
        width: CONSOLE.width,
        depth: CONSOLE.depth,
      },
    ],
    physics: { density: SPACECRAFT_ALUMINIUM_DENSITY, material: "aluminium" },
  };
}