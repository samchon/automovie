import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBox } from "../../models/props/container/AutoMovieArchetypeBox";
import { PRODUCT } from "../model-laws/PRODUCT";
import { TWICE } from "../model-laws/TWICE";
import { BOX_BANDS } from "./BOX_BANDS";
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
  params: AutoMovieArchetypeBox.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBox.Affordance,
  AutoMovieArchetypeBox.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "box",
    units: BOX_UNITS,
    seed,
    fixed: { ...params, load: params.load ?? 0 },
    bands: BOX_BANDS,
  });
  if (!dimensions.success) return dimensions;
  const { width, height, depth, mass, load } = dimensions.value
    .values as Readonly<Record<AutoMovieArchetypeBox.Dimension, number>>;
  const bars: boolean = params.sideHandles === true;
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "cardboard box",
    dimensions: dimensions.value,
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
        (side): IAutoMovieModelSite<AutoMovieArchetypeBox.Affordance> => {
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
                aperture: AutoMovieCoreModelCompiler.derive(TWICE, {
                  a: BAR_RADIUS,
                }),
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
      mass: AutoMovieCoreModelCompiler.derive(
        {
          terms: [
            { factor: 1, powers: { mass: 1 } },
            { factor: 1, powers: { load: 1 } },
          ],
        },
        { mass, load },
      ),
      material: "paper",
    },
  });
}

/** One side's round bar at half height and its two mounts to the wall. */
function declareBar(side: (typeof SIDES)[number]): IAutoMovieModelElement[] {
  const wall = { part: "box", align: { x: side.edge } } as const;
  const x: number = AutoMovieCoreModelCompiler.derive(PRODUCT, {
    a: side.out,
    b: BAR_STAND,
  });
  /** The bar's end on one side of its middle. */
  const along = (end: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 0.5, powers: { end: 1, length: 1 } }] },
      { end, length: BAR_LENGTH },
    );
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
