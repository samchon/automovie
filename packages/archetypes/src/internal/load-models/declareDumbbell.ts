import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetypeDensity } from "../../models/core/AutoMovieArchetypeDensity";
import type { AutoMovieArchetypeDumbbell } from "../../models/gym/AutoMovieArchetypeDumbbell";
import { touching } from "../contact-surfaces/touching";
import { LOAD_COLORS } from "./LOAD_COLORS";

/**
 * A short handle with a head at each end.
 *
 * Each head is a cylinder `squat` radii thick, never thinner than the
 * handle, whose radius the compiler solves so that the two heads and the handle
 * weigh the stated mass: the handle is weighed first, in steel, and the heads
 * share the rest.
 */
export function declareDumbbell(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeDumbbell.Dimension>,
  params: AutoMovieArchetypeDumbbell.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDumbbell.Affordance,
  AutoMovieArchetypeDumbbell.Dimension
> {
  const colors = { ...LOAD_COLORS.dumbbell, ...params.colors };
  const handle = { dimension: "handle" } as const;
  const diameter = { dimension: "diameter" } as const;
  const mass = { dimension: "mass" } as const;
  const slim = { operator: "/", left: diameter, right: 2 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "dumbbell",
    name: "dumbbell",
    draw,
    parts: [
      {
        id: "handle",
        color: colors.handle,
        shape: {
          type: "strut",
          radius: slim,
          from: {
            part: null,
            offset: { x: { operator: "*", left: -0.5, right: handle } },
          },
          to: { part: null, offset: { x: { operator: "*", left: 0.5, right: handle } } },
        },
      },
      ...([
        { name: "left", side: 1, end: "max" },
        { name: "right", side: -1, end: "min" },
      ] as const).map(
        (
          { name, side, end },
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeDumbbell.Dimension> => ({
          id: `head-${name}`,
          color: colors.heads,
          shape: {
            type: "strut",
            radius: {
              after: ["handle"],
              density: AutoMovieArchetypeDensity.STEEL,
              minimum: slim,
            },
            length: { radii: { dimension: "squat" } },
            // The head stands on the handle's end and runs away from its middle.
            from: { part: "handle", align: { y: end } },
            to: {
              part: null,
              offset: { x: { operator: "*", left: side, right: handle } },
            },
          },
        }),
      ),
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        aperture: diameter,
        length: handle,
      },
    ]),
    physics: { mass, material: "steel" },
  };
}
