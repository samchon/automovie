import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IWirePanel } from "./IWirePanel";

/**
 * Wire mesh over the panels of a basket, each named `<panel>-wires`.
 *
 * @todo The compiler's `net` has no collider and no mass. One that has both
 *   replaces the undrawn panel behind each mesh.
 */
export function declareWirePanels<D extends string>(mesh: {
  panels: readonly IWirePanel<D>[];

  /** Thickness of a wire, metres. */
  wire: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Greatest distance between two wires, metres. */
  pitch: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The wires' colour. */
  color: string;
}): {
  parts: Node<IAutoMovieModelElement, D>[];
  connections: Node<IAutoMovieModelConnection, D>[];
} {
  const { panels, wire, pitch, color } = mesh;
  return {
    parts: panels.map(
      ({ panel, across, up }): Node<IAutoMovieModelElement, D> => ({
        id: `${panel}-wires`,
        color,
        shape: {
          type: "net",
          corners: CORNERS.map(([x, y]) => ({
            x: scaled(x, across),
            y: scaled(y, up),
          })),
          pitch,
          width: wire,
          depth: wire,
        },
      }),
    ),
    connections: panels.map(
      ({ panel, facing }): Node<IAutoMovieModelConnection, D> => ({
        parent: { part: panel, ...(facing === undefined ? {} : { facing }) },
        child: { part: `${panel}-wires` },
      }),
    ),
  };
}

type Node<T, D extends string> = IAutoMovieModelDeclaration.INode<T, D>;

/** A panel's corners in order round it, as shares of its extent from its middle. */
const CORNERS = [
  [-0.5, -0.5],
  [0.5, -0.5],
  [0.5, 0.5],
  [-0.5, 0.5],
] as const;
