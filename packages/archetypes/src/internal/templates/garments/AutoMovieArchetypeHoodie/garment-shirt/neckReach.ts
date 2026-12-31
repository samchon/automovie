import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";

/**
 * The figure `<side>.neckReach`, below which the length of what is sewn to one side of the
 * neckline is sought. Neither the front nor the back of a neckline is longer than the way down
 * the torso and out to the shoulder.
 */
export function neckReach(
  params: Pick<
    AutoMovieArchetypeShirt.IDraft<IAutoMovieGarmentDeclaration.Formula>,
    "left" | "right" | "torso"
  >,
): readonly IAutoMovieGarmentDeclaration.IFigure[] {
  return (["left", "right"] as const).map((side) => ({
    id: `${side}.neckReach`,
    value: {
      type: "product",
      values: [
        2,
        {
          type: "sum",
          values: [params.torso, (params[side] ?? params.left).shoulder],
        },
      ],
    },
  }));
}
