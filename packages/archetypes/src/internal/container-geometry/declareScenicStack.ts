import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scenicOctagon } from "./scenicOctagon";

/** One eight-sided section of a stack, its sizes as shares of the whole. */
interface IScenicLayer {
  id: string;
  color: string;

  /** Height, as a share of the whole. */
  height: number;

  /** Width and depth of the lower and the upper face, as shares. */
  lower: number;
  upper: number;
}

/** Eight-sided tapered sections standing one on another from the ground up. */
export function declareScenicStack(
  width: number,
  depth: number,
  height: number,
  layers: readonly IScenicLayer[],
): {
  parts: readonly IAutoMovieModelElement[];
  connections: readonly IAutoMovieModelConnection[];
} {
  return {
    parts: layers.map((layer): IAutoMovieModelElement => ({
      id: layer.id,
      shape: {
        type: "loft",
        outer: [
          scenicOctagon(width * layer.lower, depth * layer.lower, 0),
          scenicOctagon(
            width * layer.upper,
            depth * layer.upper,
            height * layer.height,
          ),
        ],
      },
      color: layer.color,
    })),
    connections: layers.map((layer, index): IAutoMovieModelConnection => ({
      parent:
        index === 0
          ? { part: null }
          : { part: layers[index - 1]!.id, align: { y: "max" } },
      child: { part: layer.id, align: { y: "min" } },
    })),
  };
}
