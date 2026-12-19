import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { width, height, diameter, brace },
    );
  const radius: number = law([{ factor: 0.5, powers: { diameter: 1 } }]);
  // The flat bars stand against the back of the round bars.
  const back: number = law([{ factor: -0.5, powers: { diameter: 1 } }]);
  const color: string = "#5d6166";
  // From the plane of the first bar's outer face to that of the last's.
  const face = (
    copy: "first" | "last",
    x: "min" | "max",
    toward: 1 | -1,
  ): IAutoMovieModelAnchor => ({
    part: null,
    cast: {
      from: { part: null, offset: { z: back } },
      toward: { x: toward, y: 0, z: 0 },
      stop: { plane: { part: "bar", copy, align: { x }, turn: { z: 90 } } },
    },
  });
  const bar: IAutoMovieModelElement = {
    id: "bar",
    color,
    surface: "steel",
    shape: {
      type: "strut",
      radius,
      from: { part: null },
      to: { part: null, offset: { y: height } },
    },
  };
  const crossbar: IAutoMovieModelElement = {
    id: "flat",
    color,
    surface: "steel",
    shape: {
      type: "plate",
      width: CELL_FRONT_ESTIMATES.flat,
      thickness: flat,
      from: face("first", "min", -1),
      to: face("last", "max", 1),
      across: { x: 0, y: 1, z: 0 },
      lies: "below",
    },
  };
  return {
    id,
    name: "cell front",
    dimensions,
    parts: [bar, crossbar],
    repeats: [
      {
        parts: ["bar"],
        // As many bar axes as fit with their sections inside the width.
        course: {
          type: "line",
          along: "x",
          align: "center",
          length: law([
            { factor: 1, powers: { width: 1 } },
            { factor: -1, powers: { diameter: 1 } },
          ]),
        },
        spacing,
        first: 1,
        sites: [
          {
            id: "bar",
            kind: "bar",
            symmetry: "round",
            grip: "power",
            at: {
              part: "bar",
              axes: "model",
              facing: {
                out: { x: 0, y: 0, z: 1 },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            aperture: diameter,
            length: height,
          },
        ],
        // One bar weighs the stated mass.
        mass,
      },
      {
        parts: ["flat"],
        at: { part: null, offset: { y: brace } },
        // Every brace below the ceiling.
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: law([
            { factor: 1, powers: { height: 1 } },
            { factor: -1, powers: { brace: 1 } },
          ]),
          space: "start",
        },
        spacing: brace,
        first: 1,
      },
    ],
    connections: [],
    physics: { material: "steel" },
  };
}
