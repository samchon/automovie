import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeMovingWalkway } from "../../models/architecture/building/AutoMovieArchetypeMovingWalkway";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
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
  // `share` of the width out to a handrail's side, `sign` toward `+X` or `-X`.
  const out = (share: number, sign: 1 | -1): number =>
    AutoMovieCoreModelCompiler.derive(
      {
        terms: [
          { factor: sign * share, powers: { width: 1 } },
          { factor: sign * 2 * share * MOVING_WALKWAY_RAIL_OFFSET },
        ],
      },
      { width },
    );
  // A handrail's distance from the middle, and the landings' width over both.
  const rail: number = out(0.5, 1);
  const across: number = out(1, 1);
  const top = { part: null };
  const plates = declareBoxes([
    {
      id: "entryLanding",
      size: [across, PLATE, LANDING],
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
      size: [across, PLATE, LANDING],
      on: { part: "band", align: { y: "max", z: "max" } },
      by: { y: "max", z: "min" },
      color: "#8a8f96",
    },
  ]);
  const sides = [
    ["left", rail],
    ["right", out(0.5, -1)],
  ] as const;
  return {
    id,
    name: "moving walkway",
    dimensions,
    parts: [
      ...plates.parts,
      ...declareBars(
        sides.map(([side, x]) => ({
          id: `${side}Rail`,
          radius: 0.04,
          // Along the pallet band, from its entry end to its exit end.
          from: {
            part: "band",
            align: { y: "max", z: "min" },
            offset: { x, y: handrail },
          },
          to: {
            part: "band",
            align: { y: "max", z: "max" },
            offset: { x, y: handrail },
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
