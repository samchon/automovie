import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeCellFront } from "../../models/architecture/building/AutoMovieArchetypeCellFront";
import { touching } from "../contact-surfaces/touching";

/**
 * Upright round bars `spacing` apart, as many as fit across the cell, with flat
 * bars behind them every `brace` up to the ceiling.
 */
export function declareCellFront(
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
  color: string,
): IAutoMovieModelDeclaration<AutoMovieArchetypeCellFront.Affordance, Dimension> {
  const width: Quantity = { dimension: "width" };
  const height: Quantity = { dimension: "height" };
  const diameter: Quantity = { dimension: "diameter" };
  const spacing: Quantity = { dimension: "spacing" };
  const brace: Quantity = { dimension: "brace" };
  const flat: Quantity = { dimension: "flat" };
  const mass: Quantity = { dimension: "mass" };
  const radius: Quantity = { operator: "*", left: diameter, right: 0.5 };
  // The flat bars stand against the back of the round bars.
  const back: Quantity = { operator: "*", left: diameter, right: -0.5 };
  // From the plane of the first bar's outer face to that of the last's.
  const face = (
    copy: "first" | "last",
    x: "min" | "max",
    toward: 1 | -1,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension> => ({
    part: null,
    cast: {
      from: { part: null, offset: { z: back } },
      toward: { x: toward, y: 0, z: 0 },
      stop: { plane: { part: "bar", copy, align: { x }, turn: { z: 90 } } },
    },
  });
  const bar: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> =
    {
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
  const crossbar: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelElement,
    Dimension
  > = {
    id: "flat",
    color,
    surface: "steel",
    shape: {
      type: "plate",
      width: { dimension: "flatWidth" },
      thickness: flat,
      from: face("first", "min", -1),
      to: face("last", "max", 1),
      across: { x: 0, y: 1, z: 0 },
      lies: "below",
    },
  };
  return {
    type: "model",
    location,
    id: id ?? "cellFront",
    name: "cell front",
    draw,
    parts: [bar, crossbar],
    repeats: [
      {
        parts: ["bar"],
        // As many bar axes as fit with their sections inside the width.
        course: {
          type: "line",
          along: "x",
          align: "center",
          length: { operator: "-", left: width, right: diameter },
        },
        spacing,
        first: 1,
        sites: touching([
          {
            id: "bar",
            symmetry: "round",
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
        ]),
        // One bar weighs the stated mass.
        mass,
      },
      {
        parts: ["flat"],
        at: { part: null, offset: { y: brace } },
        // The last brace's top edge must fit below the ceiling.
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: {
            operator: "-",
            left: { operator: "-", left: height, right: brace },
            right: { operator: "*", left: 0.5, right: { dimension: "flatWidth" } },
          },
        },
        spacing: brace,
        first: 1,
      },
    ],
    connections: [],
    physics: { material: "steel" },
  };
}
type Dimension = AutoMovieArchetypeCellFront.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;
