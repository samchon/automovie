import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawerUnit } from "../../models/furniture/AutoMovieArchetypeDrawerUnit";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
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
  const drawers: number = chest ? 3 : 4;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const pitch: number = law([{ factor: 1, powers: { height: 1, drawers: -1 } }], {
    height,
    drawers,
  });
  const less = (name: string, value: number, by: number): number =>
    law([{ factor: 1, powers: { [name]: 1 } }, { factor: -by }], {
      [name]: value,
    });
  const carcass: number = less("depth", depth, PANEL);
  const boxWidth: number = less("width", width, 0.06);
  const boxHeight: number = less("pitch", pitch, 0.06);
  const boxDepth: number = less("depth", depth, PANEL + 0.03);
  const frontWidth: number = less("width", width, 0.02);
  const frontHeight: number = less("pitch", pitch, 0.02);
  const rear: number = law([{ factor: -0.5, powers: { depth: 1 } }], { depth });
  return {
    id: params.id,
    name: chest ? "chest of drawers" : "filing cabinet",
    dimensions,
    parts: [
      {
        id: "carcass",
        shape: { type: "box", width, height, depth: carcass },
        color: chest ? "#9b7a55" : "#8f979e",
        density: 0.3,
      },
      {
        id: "box",
        shape: {
          type: "box",
          width: boxWidth,
          height: boxHeight,
          depth: boxDepth,
        },
        color: "#c9a77c",
        density: 0.1,
      },
      {
        id: "front",
        shape: {
          type: "box",
          width: frontWidth,
          height: frontHeight,
          depth: PANEL,
        },
        color: chest ? "#b08a60" : "#8f979e",
      },
      ...(chest
        ? [
            {
              id: "pull",
              shape: {
                type: "strut",
                radius: PULL / 2,
                from: {
                  part: "front",
                  align: { z: "max" },
                  offset: { x: -GRIP / 2, z: PULL },
                },
                to: {
                  part: "front",
                  align: { z: "max" },
                  offset: { x: GRIP / 2, z: PULL },
                },
              },
              color: "#55595f",
            } satisfies IAutoMovieModelElement,
          ]
        : []),
    ],
    // The drawers stand a pitch apart up the carcass's front, each in its own
    // half-pitch.
    repeats: [
      {
        parts: chest ? ["box", "front", "pull"] : ["box", "front"],
        at: { part: "carcass", align: { y: "min", z: "max" } },
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: height,
          space: "around",
        },
        count: drawers,
        first: 1,
        joints: [
          {
            id: "drawer",
            kind: "slider",
            at: {
              part: null,
              offset: { z: chest ? PANEL + PULL : PANEL },
              facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            travel,
            carries: chest ? ["front", "pull", "box"] : ["front", "box"],
          },
        ],
        sites: chest
          ? [
              {
                id: "pull",
                kind: "handle",
                symmetry: "none",
                at: {
                  part: "front",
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
              },
            ]
          : [],
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: rear } },
        child: { part: "carcass", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "box", align: { z: "max" } },
      },
      {
        parent: { part: null },
        child: { part: "front", align: { z: "min" } },
      },
    ],
    sites: declareStorageFaces(width, height, depth),
    physics: {
      mass,
      material: "composite",
      acoustic: chest ? "wood" : "metal",
    },
  };
}
