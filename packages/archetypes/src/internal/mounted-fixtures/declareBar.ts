import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { touching } from "../contact-surfaces/touching";

/**
 * A level round bar whose top is at `height`, held at both ends by a post to
 * the floor or, for a grab bar, by a stub back to the wall.
 */
export function declareBar(
  kind: AutoMovieArchetypeBar.Kind,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBar.Affordance, Dimension> {
  const height: Quantity = { dimension: "height" };
  const diameter: Quantity = { dimension: "diameter" };
  const length: Quantity = { dimension: "length" };
  const radius: Quantity = { operator: "*", left: diameter, right: 0.5 };
  const y: Quantity = { operator: "-", left: height, right: radius };
  const left: Quantity = { operator: "*", left: length, right: -0.5 };
  const right: Quantity = { operator: "*", left: length, right: 0.5 };
  // From the bar's axis back to the wall behind a grab bar.
  const wall: Quantity = {
    operator: "-",
    left: { operator: "*", left: { dimension: "gap" }, right: -1 },
    right: radius,
  };
  const ends = [
    { id: "support-left", end: "max", x: right },
    { id: "support-right", end: "min", x: left },
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? kind,
    name: NAMES[kind],
    draw,
    relations: [
      { type: "apart", things: ["support-left"], from: ["support-right"] },
    ],
    parts: [
      {
        id: "bar",
        color: "#8a8d91",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: { x: left, y } },
          to: { part: null, offset: { x: right, y } },
        },
      },
      ...ends.map(
        ({
          id: support,
          end,
          x,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: support,
          color: "#55595f",
          shape: {
            type: "strut",
            radius:
              kind === "grab"
                ? radius
                : { operator: "*", left: { dimension: "post" }, right: 0.5 },
            from: { part: "bar", align: { y: end } },
            to:
              kind === "grab"
                ? {
                    part: "bar",
                    align: { y: end },
                    axes: "model",
                    offset: { z: wall },
                  }
                : { part: null, offset: { x } },
          },
        }),
      ),
    ],
    sites: touching([
      {
        id: "bar",
        kind: "bar",
        symmetry: "round",
        grip: "power",
        at: {
          part: "bar",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
        aperture: diameter,
        length,
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
}
type Dimension = AutoMovieArchetypeBar.Dimension;

type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const NAMES: Readonly<Record<AutoMovieArchetypeBar.Kind, string>> = {
  high: "high bar",
  grab: "grab bar",
  rail: "rail",
};
