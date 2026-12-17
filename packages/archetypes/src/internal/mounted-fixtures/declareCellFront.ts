import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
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
  const span: number = (bars - 1) * spacing;
  const color: string = "#5d6166";
  const numbers: readonly number[] = Array.from(
    { length: bars },
    (_, index) => index + 1,
  );
  return {
    id,
    name: "cell front",
    dimensions,
    parts: [
      ...numbers.map((bar): IAutoMovieModelElement => {
        const x: number = (bar - 1) * spacing - span / 2;
        return {
          id: `bar-${bar}`,
          color,
          surface: "steel",
          shape: {
            type: "strut",
            radius: diameter / 2,
            from: { part: null, offset: { x } },
            to: { part: null, offset: { x, y: height } },
          },
        };
      }),
      ...Array.from(
        { length: flats },
        (_, index): IAutoMovieModelElement => ({
          id: `flat-${index + 1}`,
          color,
          surface: "steel",
          shape: {
            type: "box",
            width: span + diameter,
            height: CELL_FRONT_ESTIMATES.flat,
            depth: flat,
          },
        }),
      ),
    ],
    connections: Array.from({ length: flats }, (_, index) => ({
      parent: {
        part: null,
        offset: { y: (index + 1) * brace, z: -diameter / 2 },
      },
      child: { part: `flat-${index + 1}`, align: { z: "max" } },
    })),
    sites: numbers.map(
      (
        bar,
      ): IAutoMovieModelSite<AutoMovieArchetypeCellFront.Affordance> => ({
        id: `bar${bar}`,
        kind: "bar",
        symmetry: "round",
        grip: "power",
        at: {
          part: `bar-${bar}`,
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
    physics: { mass: mass * bars, material: "steel" },
  };
}
