import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { squareNet } from "../contact-surfaces/squareNet";
import type { IWirePanel } from "./IWirePanel";

/**
 * Wire mesh over the panels of a basket, each named `<panel>-wires`.
 *
 * The undrawn panel behind each mesh is what things touch and what has its mass.
 */
export function declareWirePanels<D extends string>(mesh: {
  panels: readonly IWirePanel<D>[];

  /** Thickness of a wire, metres. */
  wire: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Greatest distance between two wires, metres. */
  pitch: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The wires' colour. */
  color: string;

  /** Material density of the wire mesh, kilograms per cubic metre. */
  density?: IAutoMovieModelDeclaration.IBind<number, D>;
}): {
  parts: Node<IAutoMovieModelElement, D>[];
  connections: Node<IAutoMovieModelConnection, D>[];
} {
  const { panels, wire, pitch, color, density } = mesh;
  return {
    parts: panels.map(
      ({ panel, across, up }): Node<IAutoMovieModelElement, D> => ({
        id: `${panel}-wires`,
        color,
        ...(density === undefined ? {} : { density }),
        shape: squareNet({
          corners: CORNERS.map(([x, y]) => ({
            x: scaled(x, across),
            y: scaled(y, up),
          })),
          pitch,
          twine: wire,
        }),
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
