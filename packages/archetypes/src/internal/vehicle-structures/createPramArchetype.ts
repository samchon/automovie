import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { PRAM_BANDS } from "./PRAM_BANDS";
import { PRAM_CLEARANCE } from "./PRAM_CLEARANCE";
import { PRAM_DEPTH } from "./PRAM_DEPTH";
import { PRAM_FLOOR } from "./PRAM_FLOOR";
import { PRAM_GRIP } from "./PRAM_GRIP";
import { PRAM_REACH } from "./PRAM_REACH";
import { PRAM_UNITS } from "./PRAM_UNITS";
import { PRAM_WHEEL } from "./PRAM_WHEEL";
import { UPRIGHT } from "./UPRIGHT";

/** A bassinet on a four-wheeled chassis, pushed by a bar at its back. */
export function createPramArchetype(
  params: AutoMovieArchetypePram.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePram.Affordance,
  AutoMovieArchetypePram.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "pram",
    units: PRAM_UNITS,
    seed,
    fixed: params,
    bands: PRAM_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declarePram(dimensions.value, params.id));
}

function declarePram(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypePram.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePram.Affordance,
  AutoMovieArchetypePram.Dimension
> {
  const { length, width, handleHeight, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePram.Dimension, number>
  >;
  // Both axles stand under the bassinet's ends; the push bar reaches behind.
  const bed: number = (length - PRAM_REACH);
  const barLength: number = (width - 0.1);
  const ahead: number = 0.5 * bed;
  const behind: number = (-0.5 * bed - PRAM_REACH);
  return {
    id,
    name: "pram",
    dimensions,
    parts: [
      ...(
        [
          ["frontLeftWheel", 1, 1, PRAM_WHEEL.front],
          ["frontRightWheel", -1, 1, PRAM_WHEEL.front],
          ["backLeftWheel", 1, -1, PRAM_WHEEL.rear],
          ["backRightWheel", -1, -1, PRAM_WHEEL.rear],
        ] as const
      ).map(
        ([wheel, side, end, radius]): IAutoMovieModelElement => {
          const z: number = end * ahead;
          return {
            id: wheel,
            shape: {
              type: "strut",
              radius,
              from: {
                part: null,
                offset: {
                  x: ((side / 2) * width - 0.015),
                  y: radius,
                  z,
                },
              },
              to: {
                part: null,
                offset: {
                  x: ((side / 2) * width + 0.015),
                  y: radius,
                  z,
                },
              },
            },
            color: "#1d1f22",
          };
        },
      ),
      {
        id: "bassinet",
        shape: {
          type: "box",
          width: (width - 0.06),
          height: PRAM_DEPTH,
          depth: bed,
        },
        color: "#3a4a6b",
      },
      ...(
        [
          ["leftPushRod", "max", 1],
          ["rightPushRod", "min", -1],
        ] as const
      ).map(
        ([rod, edge, side]): IAutoMovieModelElement => ({
          id: rod,
          shape: {
            type: "strut",
            radius: PRAM_GRIP / 2,
            from: {
              part: "bassinet",
              align: { x: edge, y: "max", z: "min" },
              offset: { x: -side * 0.02 },
            },
            to: {
              part: null,
              offset: {
                x: (side / 2) * barLength,
                y: handleHeight,
                z: behind,
              },
            },
          },
          color: "#8a8d91",
        }),
      ),
      {
        id: "bar",
        shape: {
          type: "strut",
          radius: PRAM_GRIP / 2,
          from: { part: "rightPushRod", align: { y: "max" } },
          to: { part: "leftPushRod", align: { y: "max" } },
        },
        color: "#2c2f33",
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: 2 * PRAM_WHEEL.rear + PRAM_CLEARANCE },
        },
        child: { part: "bassinet", align: { y: "min" } },
      },
    ],
    sites: [
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: { part: "bar", ...UPRIGHT },
        grip: "power",
        aperture: PRAM_GRIP,
        length: barLength,
      },
      {
        id: "bassinet",
        kind: "surface",
        at: {
          part: "bassinet",
          align: { y: "min" },
          offset: { y: PRAM_FLOOR },
        },
        width: barLength,
        depth: (bed - 0.04),
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
