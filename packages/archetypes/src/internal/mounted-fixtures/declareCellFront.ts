import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../architecture/building/AutoMovieArchetypeCellFront";
import { CELL_FRONT_ESTIMATES } from "./CELL_FRONT_ESTIMATES";

/**
 * Upright round bars `spacing` apart, as many as fit across the cell, with flat
 * bars behind them every `brace` up to the ceiling.
 */
export function declareCellFront(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeCellFront.Dimension,
    object
  >,
  width: number,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCellFront.Affordance,
  AutoMovieArchetypeCellFront.Dimension
> {
  const { height, diameter, spacing, brace, flat, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeCellFront.Dimension, number>
    >;
  const bars: number = Math.floor((width - diameter) / spacing) + 1;
  const flats: number = Math.ceil(height / brace) - 1;
  const color: string = "#5d6166";
  const bar: IAutoMovieModelElement = {
    id: "bar",
    color,
    surface: "steel",
    shape: {
      type: "strut",
      radius: diameter / 2,
      from: { part: null },
      to: { part: null, offset: { y: height } },
    },
  };
  const crossbar: IAutoMovieModelElement = {
    id: "flat",
    color,
    surface: "steel",
    shape: {
      type: "box",
      width: (bars - 1) * spacing + diameter,
      height: CELL_FRONT_ESTIMATES.flat,
      depth: flat,
    },
  };
  return {
    id,
    name: "cell front",
    dimensions,
    parts: flats > 0 ? [bar, crossbar] : [bar],
    repeats: [
      {
        parts: ["bar"],
        course: { type: "line", along: "x", align: "center" },
        count: bars,
        spacing,
        first: 1,
        // One bar weighs the stated mass.
        mass,
      },
      ...(flats > 0
        ? [
            {
              parts: ["flat"],
              at: { part: null, offset: { y: brace } },
              course: { type: "line", along: "y", align: "min" },
              count: flats,
              spacing: brace,
              first: 1,
            } satisfies IAutoMovieModelRepeat,
          ]
        : []),
    ],
    connections:
      flats > 0
        ? [
            {
              parent: { part: null, offset: { z: -diameter / 2 } },
              child: { part: "flat", align: { z: "max" } },
            },
          ]
        : [],
    sites: Array.from(
      { length: bars },
      (_, index): IAutoMovieModelSite<AutoMovieArchetypeCellFront.Affordance> => ({
        id: `bar${index + 1}`,
        kind: "bar",
        symmetry: "round",
        grip: "power",
        at: {
          part: `bar-${index + 1}`,
          axes: "model",
          facing: {
            out: { x: 0, y: 0, z: 1 },
            along: { x: 0, y: 1, z: 0 },
          },
        },
        aperture: diameter,
        length: height,
      }),
    ),
    physics: { material: "steel" },
  };
}
