import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../architecture/building/AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { MOVING_WALKWAY_BANDS } from "./MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_LANDING as LANDING } from "./MOVING_WALKWAY_LANDING";
import { MOVING_WALKWAY_PLATE as PLATE } from "./MOVING_WALKWAY_PLATE";
import { MOVING_WALKWAY_RAIL_OFFSET } from "./MOVING_WALKWAY_RAIL_OFFSET";
import { MOVING_WALKWAY_UNITS } from "./MOVING_WALKWAY_UNITS";

/** A level pallet band between two landings, with a handrail on each side. */
export function createMovingWalkwayArchetype(
  params: AutoMovieArchetypeMovingWalkway.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMovingWalkway.Affordance,
  AutoMovieArchetypeMovingWalkway.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "movingWalkway",
    units: MOVING_WALKWAY_UNITS,
    seed,
    fixed: params,
    bands: MOVING_WALKWAY_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareMovingWalkway(dimensions.value, params.id),
  );
}

function declareMovingWalkway(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeMovingWalkway.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMovingWalkway.Affordance,
  AutoMovieArchetypeMovingWalkway.Dimension
> {
  const { length, width, handrail, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeMovingWalkway.Dimension, number>
  >;
  const rail: number = width / 2 + MOVING_WALKWAY_RAIL_OFFSET;
  const top = { part: null };
  const plates = declareBoxes([
    {
      id: "entryLanding",
      size: [2 * rail, PLATE, LANDING],
      on: top,
      by: { y: "max", z: "max" },
      color: "#8a8f96",
    },
    {
      id: "band",
      size: [width, PLATE, length],
      on: top,
      by: { y: "max", z: "min" },
      color: "#4b5058",
    },
    {
      id: "exitLanding",
      size: [2 * rail, PLATE, LANDING],
      on: { part: "band", align: { y: "max", z: "max" } },
      by: { y: "max", z: "min" },
      color: "#8a8f96",
    },
  ]);
  const sides = [
    ["left", 1],
    ["right", -1],
  ] as const;
  return {
    id,
    name: "moving walkway",
    dimensions,
    parts: [
      ...plates.parts,
      ...declareBars(
        sides.map(([side, sign]) => ({
          id: `${side}Rail`,
          radius: 0.04,
          from: { part: null, offset: { x: sign * rail, y: handrail } },
          to: {
            part: null,
            offset: { x: sign * rail, y: handrail, z: length },
          },
          color: "#111111",
        })),
      ),
    ],
    connections: plates.connections,
    sites: [
      ...(
        [
          ["entryLanding", LANDING],
          ["exitLanding", LANDING],
          ["band", length],
        ] as const
      ).map(
        ([plate, depth]) =>
          ({
            id: plate,
            kind: "surface",
            at: { part: plate, align: { y: "max" } },
            width,
            depth,
          }) as const,
      ),
      ...sides.map(
        ([side]) =>
          ({
            id: `${side}Handrail`,
            kind: "handle",
            symmetry: "round",
            grip: "power",
            at: {
              part: `${side}Rail`,
              axes: "model",
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: 1 },
              },
            },
            length,
            aperture: 0.08,
          }) as const,
      ),
    ],
    physics: { mass, material: "steel" },
  };
}
