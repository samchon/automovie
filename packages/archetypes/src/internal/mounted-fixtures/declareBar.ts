import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBar } from "../../models/architecture/structure/AutoMovieArchetypeBar";
import { touching } from "../contact-surfaces/touching";
import { FIXTURE_COLORS } from "./FIXTURE_COLORS";

/**
 * A level round bar whose top is at `height`, held at both ends by a post to
 * the floor or by a stub back to the wall.
 */
export function declareBar(
  form: AutoMovieArchetypeBar.IForm,
  params: AutoMovieArchetypeBar.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBar.Affordance, Dimension> {
  const colors = { ...FIXTURE_COLORS.bar, ...params.colors };
  const hung: boolean = form.held === "wall";
  const height: Quantity = { dimension: "height" };
  const diameter: Quantity = { dimension: "diameter" };
  const length: Quantity = { dimension: "length" };
  const radius: Quantity = { operator: "*", left: diameter, right: 0.5 };
  const y: Quantity = { operator: "-", left: height, right: radius };
  const left: Quantity = { operator: "*", left: length, right: -0.5 };
  const right: Quantity = { operator: "*", left: length, right: 0.5 };
  // From the bar's axis back to the wall behind it.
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
    location: params.location,
    id: params.id ?? params.kind ?? form.name,
    name: form.name,
    draw,
    relations: [
      { type: "apart", things: ["support-left"], from: ["support-right"] },
    ],
    // The supports end in the bar's axis.
    fits: [{ parts: ["bar", ...ends.map(({ id }) => id)], depth: radius }],
    parts: [
      {
        id: "bar",
        color: colors.bar,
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
          color: colors.support,
          shape: {
            type: "strut",
            radius: hung
              ? radius
              : { operator: "*", left: { dimension: "post" }, right: 0.5 },
            from: { part: "bar", align: { y: end } },
            to: hung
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
        symmetry: "round",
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
