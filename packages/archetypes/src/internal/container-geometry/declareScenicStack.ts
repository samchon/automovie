import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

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
  const share = (size: number, factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { size: 1 } }] },
      { size },
    );
  return {
    parts: layers.map((layer): IAutoMovieModelElement => ({
      id: layer.id,
      shape: {
        type: "loft",
        outer: [
          {
            y: 0,
            radius: {
              x: share(width, layer.lower * 0.5),
              z: share(depth, layer.lower * 0.5),
            },
            segments: 8,
          },
          {
            y: share(height, layer.height),
            radius: {
              x: share(width, layer.upper * 0.5),
              z: share(depth, layer.upper * 0.5),
            },
            segments: 8,
          },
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
