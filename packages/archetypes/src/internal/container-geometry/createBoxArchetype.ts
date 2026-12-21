import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { BOX_LOAD } from "./BOX_LOAD";
import { BOX_UNITS } from "./BOX_UNITS";

/** A side handle's bar radius, length and distance from the wall, metres. */
const BAR_RADIUS: number = 0.018;
const BAR_LENGTH: number = 0.22;
const BAR_STAND: number = 0.065;
const MOUNT_RADIUS: number = 0.012;
const BAR: string = "#8e633c";

const SIDES = [
  { id: "left", edge: "max", out: 1 },
  { id: "right", edge: "min", out: -1 },
] as const;
const ENDS: readonly number[] = [-1, 1];

/** A cardboard carton, plain or with a round handle on each side. */
export function createBoxArchetype(
  params: AutoMovieArchetypeBox.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBox.Affordance,
  AutoMovieArchetypeBox.Dimension
> {
  const { location, id, sideHandles, load = 0, ...fixed } = params;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const gross = {
    operator: "+",
    left: { dimension: "mass" },
    right: { dimension: "load" },
  } as const;
  const bars: boolean = sideHandles === true;
  return {
    type: "model",
    location,
    id: id ?? "box",
    name: "cardboard box",
    draw: {
      family: "box",
      units: BOX_UNITS,
      seed,
      fixed: { ...fixed, load },
      limits: {
        width: LENGTH,
        height: bars ? { ...LENGTH, minimum: 2 * MOUNT_RADIUS } : LENGTH,
        depth: bars ? { ...LENGTH, minimum: BAR_LENGTH + 2 * MOUNT_RADIUS } : LENGTH,
        mass: { ...LENGTH, unit: "kg", source: "Empty carton and installed hardware." },
        load: {
          required: true, minimum: 0, maximum: BOX_LOAD, unit: "kg",
          source: "Payload rating of the selected carton design.",
        },
      },
    },
    parts: [
      {
        id: "box",
        shape: { type: "box", width, height, depth },
        color: "#b98d5b",
      },
      ...(bars ? SIDES.flatMap(declareBar) : []),
    ],
    connections: [
      { parent: { part: null }, child: { part: "box", align: { y: "min" } } },
    ],
    sites: [
      ...SIDES.map(
        (
          side,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<AutoMovieArchetypeBox.Affordance>,
          AutoMovieArchetypeBox.Dimension
        > => {
          const facing = {
            out: { x: side.out, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          };
          return bars
            ? {
                id: side.id,
                kind: "handle",
                symmetry: "round",
                at: { part: `${side.id}-handle`, axes: "model", facing },
                grip: "power",
                aperture: 2 * BAR_RADIUS,
                length: BAR_LENGTH,
              }
            : {
                id: side.id,
                kind: "handle",
                symmetry: "none",
                at: { part: "box", align: { x: side.edge }, facing },
                grip: "two-hand",
                length: depth,
              };
        },
      ),
      {
        id: "top",
        kind: "stack-top",
        at: { part: "box", align: { y: "max" } },
      },
      {
        id: "front",
        kind: "surface",
        at: {
          part: "box",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: height,
      },
    ],
    physics: {
      mass: gross,
      material: "paper",
    },
  };
}

/** One side's round bar at half height and its two mounts to the wall. */
function declareBar(side: (typeof SIDES)[number]): IAutoMovieModelElement[] {
  const wall = { part: "box", align: { x: side.edge } } as const;
  const x: number = side.out * BAR_STAND;
  const along = (end: number): number => end * BAR_LENGTH / 2;
  return [
    {
      id: `${side.id}-handle`,
      shape: {
        type: "strut",
        radius: BAR_RADIUS,
        round: true,
        from: { ...wall, offset: { x, z: along(-1) } },
        to: { ...wall, offset: { x, z: along(1) } },
      },
      color: BAR,
    },
    ...ENDS.map((end): IAutoMovieModelElement => {
      const z: number = along(end);
      return {
        id: `${side.id}-handle-mount-${end}`,
        shape: {
          type: "strut",
          radius: MOUNT_RADIUS,
          from: { ...wall, offset: { z } },
          to: { ...wall, offset: { x, z } },
        },
        color: BAR,
      };
    }),
  ];
}

const LENGTH = {
  minimum: 0, maximum: null, required: true, unit: "m", open: "minimum",
  source: "Positive carton dimensions with room for the selected mounts.",
} as const;
