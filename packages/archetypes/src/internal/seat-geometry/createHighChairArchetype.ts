import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";
import { HIGH_CHAIR_BANDS } from "./HIGH_CHAIR_BANDS";
import { HIGH_CHAIR_UNITS } from "./HIGH_CHAIR_UNITS";

/** A leg's diameter and the seat shell's thickness, estimates, metres. */
const LEG: number = 0.025;
const SHELL: number = 0.02;

const LEGS = [
  ["leg-1", 1, "max", 1, "max"],
  ["leg-2", -1, "min", 1, "max"],
  ["leg-3", 1, "max", -1, "min"],
  ["leg-4", -1, "min", -1, "min"],
] as const;

/** A high chair whose legs splay from the seat's corners to its footprint. */
export function createHighChairArchetype(
  params: AutoMovieArchetypeHighChair.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHighChair.Affordance,
  AutoMovieArchetypeHighChair.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "highChair",
    units: HIGH_CHAIR_UNITS,
    seed,
    fixed: params,
    bands: HIGH_CHAIR_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHighChair(dimensions.value, params.id),
  );
}

function declareHighChair(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeHighChair.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHighChair.Affordance,
  AutoMovieArchetypeHighChair.Dimension
> {
  const { width, depth, height, seatHeight, seatWidth, seatDepth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeHighChair.Dimension, number>
    >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { width, depth, height, seatHeight },
    );
  const back: number = law([
    { factor: 1, powers: { height: 1 } },
    { factor: -1, powers: { seatHeight: 1 } },
  ]);
  return {
    id,
    name: "high chair",
    dimensions,
    parts: [
      ...LEGS.map(
        ([leg, sx, x, sz, z]): IAutoMovieModelElement => ({
          id: leg,
          shape: {
            type: "strut",
            radius: LEG / 2,
            from: {
              part: null,
              offset: {
                x: law([
                  { factor: 0.5 * sx, powers: { width: 1 } },
                  { factor: (-0.5 * sx) * LEG },
                ]),
                y: LEG / 2,
                z: law([
                  { factor: 0.5 * sz, powers: { depth: 1 } },
                  { factor: (-0.5 * sz) * LEG },
                ]),
              },
            },
            to: { part: "seat", align: { x, y: "min", z } },
            round: true,
          },
          color: "#d9c7a7",
        }),
      ),
      {
        id: "seat",
        shape: {
          type: "box",
          width: seatWidth,
          height: SHELL,
          depth: seatDepth,
        },
        color: "#f2f2f2",
      },
      {
        id: "back",
        shape: {
          type: "box",
          width: seatWidth,
          height: back,
          depth: SHELL,
        },
        color: "#f2f2f2",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: seatHeight } },
        child: { part: "seat", align: { y: "max" } },
      },
      {
        parent: { part: "seat", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width: seatWidth,
        depth: seatDepth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "plastic" },
  };
}
