import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import { TABLE_ALTAR_PEDESTAL } from "./TABLE_ALTAR_PEDESTAL";
import { TABLE_BANDS } from "./TABLE_BANDS";
import { TABLE_COUNTER_OVERHANG } from "./TABLE_COUNTER_OVERHANG";
import { TABLE_LEG_INSET } from "./TABLE_LEG_INSET";
import { TABLE_LEG_RADIUS } from "./TABLE_LEG_RADIUS";
import { TABLE_PUPIL_TOP } from "./TABLE_PUPIL_TOP";
import { TABLE_SIZES } from "./TABLE_SIZES";
import { TABLE_TOP } from "./TABLE_TOP";
import { TABLE_UNITS } from "./TABLE_UNITS";

type Dimension = AutoMovieArchetypeTable.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** What stands under a top: its parts and how they meet the top. */
interface ISupport {
  parts: readonly Part[];
  connections: readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, Dimension>[];
}

/**
 * A bar counter's knee space under its top's front, metres: NKBA Guideline 9's
 * 12 in (305 mm) for a 42 in counter.
 */
const BAR_KNEE: number = 0.305;

const WOOD: string = "#a9825a";
const NAMES: Readonly<Record<AutoMovieArchetypeTable.Kind, string>> = {
  dining: "dining table",
  desk: "desk",
  counter: "counter",
  coffee: "coffee table",
  bar: "bar counter",
  serviceCounter: "service counter",
  workbench: "workbench",
  pupilDesk: "pupil desk",
  altar: "altar",
};
const LEGS = [
  { id: "leg-front-left", x: "max", z: "max", dx: -1, dz: -1 },
  { id: "leg-front-right", x: "min", z: "max", dx: 1, dz: -1 },
  { id: "leg-back-left", x: "max", z: "min", dx: -1, dz: 1 },
  { id: "leg-back-right", x: "min", z: "min", dx: 1, dz: 1 },
] as const;
const PEDESTALS = [
  { id: "pedestal-left", x: "max", dx: -1 },
  { id: "pedestal-right", x: "min", dx: 1 },
] as const;

/** A table or counter with its top, its edges and what it stands on. */
export function createTableArchetype(
  params: AutoMovieArchetypeTable.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTable.Affordance,
  AutoMovieArchetypeTable.Dimension
> {
  return declareTable(params, drawTable(params, seed));
}

function drawTable(
  params: AutoMovieArchetypeTable.IParams,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const mass = {
    minimum: 0, maximum: null, open: "minimum", required: true,
    unit: "kg", source: "Weigh the assembled table without shipping materials.",
  } as const;
  const length = {
    minimum: 0, maximum: null, open: "minimum", required: true,
    unit: "m", source: "Measure the installed run of the top.",
  } as const;
  const option = (
    kind: AutoMovieArchetypeTable.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeTable.Dimension> => ({
    bands: TABLE_BANDS[kind],
    limits: {
      ...(kind === "pupilDesk" ? {} : { mass }),
      ...(kind === "desk" || kind === "counter" || kind === "bar" ? { length } : {}),
      ...(kind === "coffee" ? {
        height: { ...length, minimum: TABLE_TOP, source: "Overall height above the floor must exceed the slab thickness." },
      } : {}),
    },
    ...(TABLE_SIZES[kind] === undefined ? {} : { choices: {
      size: {
        value: params.size,
        options: Object.fromEntries(
          Object.entries<
            Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>
          >(TABLE_SIZES[kind] ?? {}).map(([size, figures]) => [
            size,
            { figures },
          ]),
        ),
      },
    } }),
  });
  return {
    family: "table",
    units: TABLE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { length: params.length, depth: params.depth, height: params.height, mass: params.mass },
    choices: {
      kind: {
        value: params.kind,
        options: {
          dining: option("dining"),
          desk: option("desk"),
          counter: option("counter"),
          coffee: option("coffee"),
          bar: option("bar"),
          serviceCounter: option("serviceCounter"),
          workbench: option("workbench"),
          pupilDesk: option("pupilDesk"),
          altar: option("altar"),
        },
      },
    },
  };
}

function declareTable(
  params: AutoMovieArchetypeTable.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTable.Affordance, Dimension> {
  const { kind, id = "table", location } = params;
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const thickness = kind === "pupilDesk" ? TABLE_PUPIL_TOP : TABLE_TOP;
  const under: Value = { operator: "-", left: height, right: thickness };
  const support: ISupport = declareSupport(kind, length, under, depth);
  return {
    type: "model",
    location,
    id,
    name: NAMES[kind],
    draw,
    parts: [
      {
        id: "top",
        shape: { type: "box", width: length, height: thickness, depth },
        color: WOOD,
      },
      ...support.parts,
    ],
    connections: [
      {
        parent: { part: null, offset: { y: height } },
        child: { part: "top", align: { y: "max" } },
      },
      ...support.connections,
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: "top", align: { y: "max" } },
        width: length,
        depth,
      },
      {
        id: "stack",
        kind: "stack-top",
        at: { part: "top", align: { y: "max" } },
      },
      {
        id: "front",
        kind: "ledge",
        at: { part: "top", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "back",
        kind: "ledge",
        at: {
          part: "top",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        length,
      },
      {
        id: "left",
        kind: "ledge",
        at: {
          part: "top",
          align: { x: "max", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        length: depth,
      },
      {
        id: "right",
        kind: "ledge",
        at: {
          part: "top",
          align: { x: "min", y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        length: depth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}

/** Legs, pedestals or a set back base, `height` tall, under the top. */
function declareSupport(
  kind: AutoMovieArchetypeTable.Kind,
  length: Value,
  height: Value,
  depth: Value,
): ISupport {
  switch (kind) {
    case "dining":
    case "desk":
    case "coffee":
    case "workbench":
    case "pupilDesk":
      return {
        parts: LEGS.map((leg): Part => {
          // Each leg drops from under the top's corner to the floor.
          const under = {
            part: "top",
            align: { x: leg.x, y: "min", z: leg.z },
            offset: {
              x: leg.dx * TABLE_LEG_INSET,
              z: leg.dz * TABLE_LEG_INSET,
            },
          } as const;
          return {
            id: leg.id,
            shape: {
              type: "strut",
              radius: TABLE_LEG_RADIUS,
              from: {
                part: null,
                cast: {
                  from: under,
                  toward: { x: 0, y: -1, z: 0 },
                  stop: { plane: { part: null } },
                },
              },
              to: under,
            },
            color: WOOD,
          };
        }),
        connections: [],
      };
    case "altar":
      return {
        parts: PEDESTALS.map(
          (pedestal): Part => ({
            id: pedestal.id,
            shape: {
              type: "box",
              width: { operator: "*", left: TABLE_ALTAR_PEDESTAL.width, right: length },
              height,
              depth: { operator: "*", left: TABLE_ALTAR_PEDESTAL.depth, right: depth },
            },
            color: WOOD,
          }),
        ),
        connections: PEDESTALS.map(
          (pedestal): IAutoMovieModelConnection => ({
            parent: {
              part: "top",
              align: { x: pedestal.x, y: "min" },
              offset: { x: pedestal.dx * TABLE_LEG_INSET },
            },
            child: { part: pedestal.id, align: { x: pedestal.x, y: "max" } },
          }),
        ),
      };
    case "bar":
    case "counter":
    case "serviceCounter":
      return {
        parts: [
          {
            id: "base",
            shape: {
              type: "box",
              width: length,
              height,
              depth: { operator: "-", left: depth, right: kind === "bar" ? BAR_KNEE : TABLE_COUNTER_OVERHANG },
            },
            color: "#d9d5cc",
            // Authored, against the other parts: the base is hollow.
            density: 0.3,
          },
        ],
        connections: [
          {
            parent: { part: "top", align: { y: "min", z: "min" } },
            child: { part: "base", align: { y: "max", z: "min" } },
          },
        ],
      };
  }
}
