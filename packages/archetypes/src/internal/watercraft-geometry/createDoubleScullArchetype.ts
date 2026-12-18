import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDoubleScull } from "../../vehicles/water/AutoMovieArchetypeDoubleScull";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { DOUBLE_SCULL_BANDS } from "./DOUBLE_SCULL_BANDS";
import { DOUBLE_SCULL_DECK } from "./DOUBLE_SCULL_DECK";
import { DOUBLE_SCULL_FLOOR } from "./DOUBLE_SCULL_FLOOR";
import { DOUBLE_SCULL_PAINT } from "./DOUBLE_SCULL_PAINT";
import { DOUBLE_SCULL_RIM } from "./DOUBLE_SCULL_RIM";
import { DOUBLE_SCULL_UNITS } from "./DOUBLE_SCULL_UNITS";
import { DOUBLE_SCULL_WALL } from "./DOUBLE_SCULL_WALL";
import { declareHullWall } from "./declareHullWall";
import { declareSculler } from "./declareSculler";

/** A two-station racing shell with four articulated sculls. */
export function createDoubleScullArchetype(
  params: AutoMovieArchetypeDoubleScull.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeDoubleScull.Affordance,
  AutoMovieArchetypeDoubleScull.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "doubleScull",
    units: DOUBLE_SCULL_UNITS,
    seed,
    fixed: params,
    bands: DOUBLE_SCULL_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareDoubleScull(dimensions.value, params.id),
  );
}

function declareDoubleScull(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeDoubleScull.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDoubleScull.Affordance,
  AutoMovieArchetypeDoubleScull.Dimension
> {
  const { length, beam, oarLength, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeDoubleScull.Dimension, number>
  >;
  // Station, half-width at the chine and keel. The footwells lie open between
  // the third and the fourth.
  const aft = [
    [sumArchetypeTerms([-0.5, length]), 0.004, 0.072],
    [
      sumArchetypeTerms([-0.37, length]),
      sumArchetypeTerms([0.19, beam]),
      -0.055,
    ],
    [
      sumArchetypeTerms([-0.22, length]),
      sumArchetypeTerms([0.5, beam]),
      DOUBLE_SCULL_FLOOR,
    ],
  ] as const;
  const fore = [
    [
      sumArchetypeTerms([0.22, length]),
      sumArchetypeTerms([0.5, beam]),
      DOUBLE_SCULL_FLOOR,
    ],
    [
      sumArchetypeTerms([0.38, length]),
      sumArchetypeTerms([0.28, beam]),
      -0.055,
    ],
    [sumArchetypeTerms([0.5, length]), 0.004, 0.072],
  ] as const;
  const stations = [
    declareSculler("bow", 0.83, oarLength),
    declareSculler("stroke", -0.96, oarLength),
  ];
  return {
    id,
    name: "double scull",
    dimensions,
    parts: [
      declareHullWall(
        "shell",
        DOUBLE_SCULL_PAINT,
        [...aft, ...fore].map(([z, half, keel]) => ({
          z,
          outer: [
            [sumArchetypeTerms([1.1, half]), DOUBLE_SCULL_RIM],
            [half, 0],
            [sumArchetypeTerms([0.57, half]), keel],
          ],
          inner: [
            [sumArchetypeTerms([0.92 * 1.1, half]), DOUBLE_SCULL_RIM],
            [sumArchetypeTerms([0.92, half]), DOUBLE_SCULL_WALL],
            [
              sumArchetypeTerms([0.92 * 0.57, half]),
              sumArchetypeTerms([1, keel], [DOUBLE_SCULL_WALL]),
            ],
          ],
        })),
      ),
      ...(
        [
          ["aft", aft],
          ["fore", fore],
        ] as const
      ).map(
        ([end, sections]): IAutoMovieModelElement => ({
          id: `deck-${end}`,
          shape: {
            type: "loft",
            outer: sections.map(([z, half]) => {
              const x: number = sumArchetypeTerms([1.1, half]);
              const left: number = sumArchetypeTerms([-1, x]);
              const under: number = DOUBLE_SCULL_RIM - DOUBLE_SCULL_WALL;
              return [
                { x: left, y: DOUBLE_SCULL_RIM, z },
                { x, y: DOUBLE_SCULL_RIM, z },
                { x, y: under, z },
                { x: left, y: under, z },
              ];
            }),
          },
          color: DOUBLE_SCULL_DECK,
        }),
      ),
      ...stations.flatMap((station) => station.parts),
    ],
    connections: stations.flatMap((station) => station.connections ?? []),
    joints: stations.flatMap((station) => station.joints ?? []),
    sites: stations.flatMap((station) => station.sites ?? []),
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
