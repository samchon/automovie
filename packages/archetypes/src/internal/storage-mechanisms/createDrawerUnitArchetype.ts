import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawerUnit } from "../../furniture/AutoMovieArchetypeDrawerUnit";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

/**
 * A front's thickness, how far a pull stands off it and how thick its bar is,
 * and a pull's length: estimates, metres.
 */
const PANEL: number = 0.02;
const PULL: number = 0.012;
const GRIP: number = 0.12;

/**
 * A chest of three drawers with bar pulls, or the HON 510's four drawers. No
 * source read places the filing cabinet's handles.
 */
export function createDrawerUnitArchetype(
  params: AutoMovieArchetypeDrawerUnit.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStorage(params.kind, params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareDrawerUnit(dimensions.value, params));
}

function declareDrawerUnit(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStorage.Dimension,
    object
  >,
  params: AutoMovieArchetypeDrawerUnit.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrawerUnit.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const { width, height, depth, travel, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStorage.Dimension, number>
  >;
  const chest: boolean = params.kind === "chest";
  const drawers: readonly number[] = chest ? [1, 2, 3] : [1, 2, 3, 4];
  const pitch: number = height / drawers.length;
  const pulled: readonly number[] = chest ? drawers : [];
  return {
    id: params.id,
    name: chest ? "chest of drawers" : "filing cabinet",
    dimensions,
    parts: [
      {
        id: "carcass",
        shape: { type: "box", width, height, depth: depth - PANEL },
        color: chest ? "#9b7a55" : "#8f979e",
        density: 0.3,
      },
      ...drawers.flatMap((k): IAutoMovieModelElement[] => [
        {
          id: `box-${k}`,
          shape: {
            type: "box",
            width: width - 0.06,
            height: pitch - 0.06,
            depth: depth - PANEL - 0.03,
          },
          color: "#c9a77c",
          density: 0.1,
        },
        {
          id: `front-${k}`,
          shape: {
            type: "box",
            width: width - 0.02,
            height: pitch - 0.02,
            depth: PANEL,
          },
          color: chest ? "#b08a60" : "#8f979e",
        },
      ]),
      ...pulled.map(
        (k): IAutoMovieModelElement => ({
          id: `pull-${k}`,
          shape: {
            type: "strut",
            radius: PULL / 2,
            from: {
              part: `front-${k}`,
              align: { z: "max" },
              offset: { x: -GRIP / 2, z: PULL },
            },
            to: {
              part: `front-${k}`,
              align: { z: "max" },
              offset: { x: GRIP / 2, z: PULL },
            },
          },
          color: "#55595f",
        }),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { z: -depth / 2 } },
        child: { part: "carcass", align: { y: "min", z: "min" } },
      },
      ...drawers.flatMap((k) => {
        const parent = {
          part: "carcass",
          align: { y: "min", z: "max" },
          offset: { y: pitch * (k - 0.5) },
        } as const;
        return [
          { parent, child: { part: `box-${k}`, align: { z: "max" } } as const },
          {
            parent,
            child: { part: `front-${k}`, align: { z: "min" } } as const,
          },
        ];
      }),
    ],
    joints: drawers.map((k) => ({
      id: `drawer${k}`,
      kind: "slider",
      at: {
        part: "carcass",
        align: { y: "min", z: "max" },
        offset: { y: pitch * (k - 0.5), z: chest ? PANEL + PULL : PANEL },
        facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
      },
      travel,
      carries: chest
        ? [`front-${k}`, `pull-${k}`, `box-${k}`]
        : [`front-${k}`, `box-${k}`],
    })),
    sites: [
      ...declareStorageFaces(width, height, depth),
      ...pulled.map(
        (k) =>
          ({
            id: `pull${k}`,
            kind: "handle",
            symmetry: "none",
            at: {
              part: `front-${k}`,
              align: { z: "max" },
              offset: { z: PULL },
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: 1, y: 0, z: 0 },
              },
            },
            grip: "power",
            aperture: PULL,
            length: GRIP,
          }) as const,
      ),
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: chest ? "wood" : "metal",
    },
  };
}
