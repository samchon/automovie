import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IPaddleBladeBuild } from "./IPaddleBladeBuild";
import { listPaddleStations } from "./listPaddleStations";

/**
 * The two halves of a blade of even thickness, which meet at a centre ridge.
 */
export function declarePaddleBlade<D extends string>(
  blade: IPaddleBladeBuild<D>,
): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, D>[] {
  const { id, thickness, color, roughness } = blade;
  const stations = listPaddleStations(blade);
  return (
    [
      ["left", -1],
      ["right", 1],
    ] as const
  ).map(([side, sign]) => ({
    id: `${id}-${side}`,
    shape: {
      type: "loft",
      outer: stations.map(({ x, half, rise }) => {
        const z = scaled(sign, half);
        return [
          { x, y: rise, z: 0 },
          { x, y: 0, z },
          { x, y: scaled(-1, thickness), z },
          { x, y: difference(rise, thickness), z: 0 },
        ];
      }),
    },
    color,
    roughness,
  }));
}
