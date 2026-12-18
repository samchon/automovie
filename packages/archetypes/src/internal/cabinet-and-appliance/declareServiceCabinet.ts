import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

/** The standing cabinet a service machine is built on. */
interface IServiceCabinet {
  part: IAutoMovieModelElement;
  connection: IAutoMovieModelConnection;
  sites: readonly IAutoMovieModelSite<"front" | "side">[];
}

/**
 * A cabinet on the floor centred at the origin, with a surface on its front and
 * one on its `+X` side.
 */
export function declareServiceCabinet(
  size: Readonly<Record<"width" | "height" | "depth", number>>,
  color: string,
): IServiceCabinet {
  const { width, height, depth } = size;
  return {
    part: {
      id: "cabinet",
      shape: { type: "box", width, height, depth },
      color,
      density: 0.4,
    },
    connection: {
      parent: { part: null },
      child: { part: "cabinet", align: { y: "min" } },
    },
    sites: [
      {
        id: "front",
        kind: "surface",
        at: {
          part: "cabinet",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: height,
      },
      {
        id: "side",
        kind: "surface",
        at: {
          part: "cabinet",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        width: depth,
        depth: height,
      },
    ],
  };
}
