import type { IAutoMovieModelYield } from "@automovie/interface";

import { scaleLineMatter } from "./scaleLineMatter";

/**
 * State how a part gives way when it is drawn at another size in the same material.
 *
 * A sheet stretches by its thickness and bends by the cube of it. A filling takes the same
 * pressure at the same share of its depth, so its indenter and each load grow by the square.
 * Sheet accuracy bounds already describe the final scaled occurrence over its whole motion.
 *
 * @param factor Size of the drawn part over that of the stated one.
 */
export function scaleYield(give: IAutoMovieModelYield, factor: number): IAutoMovieModelYield {
  switch (give.type) {
    case "cord":
      return {
        ...give,
        matter: scaleLineMatter(give.matter, factor),
        ...(give.deviation !== undefined && { deviation: give.deviation * factor }),
      };
    case "sheet": {
      const { bending, warp, weft, shear } = give.fabric;
      return {
        ...give,
        fabric: {
          ...give.fabric,
          bending: bending * factor * factor * factor,
          ...(warp !== undefined && { warp: warp * factor }),
          ...(weft !== undefined && { weft: weft * factor }),
          ...(shear !== undefined && { shear: shear * factor }),
        },
      };
    }
    case "squeeze":
      return {
        ...give,
        area: give.area * factor * factor,
        readings: give.readings.map(({ load, depth }) => ({
          load: load * factor * factor,
          depth: depth * factor,
        })),
        greatest: give.greatest * factor,
      };
  }
}
