import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";

type Dimension = AutoMovieArchetypeMachine.Dimension;

/** The standing cabinet a service machine is built on. */
interface IServiceCabinet {
  part: IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;
  connection: IAutoMovieModelDeclaration.INode<
    IAutoMovieModelConnection,
    Dimension
  >;
  sites: readonly IAutoMovieModelDeclaration.INode<
    IAutoMovieModelSite<"front" | "side">,
    Dimension
  >[];
}

/**
 * A cabinet on the floor centred at the origin, with a surface on its front and
 * one on its `+X` side.
 */
export function declareServiceCabinet(color: string): IServiceCabinet {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  return {
    part: {
      id: "cabinet",
      shape: { type: "box", width, height, depth },
      color,
      // Authored, against the other parts: the cabinet is hollow.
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
