import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { squareNet } from "../contact-surfaces/squareNet";
import { limpNet } from "./limpNet";

/**
 * One flat side of a net: the drawn twine, and as thick as it an undrawn panel, the
 * net's id with `-stop`, which holds a ball.
 *
 * With a measured mesh the panel hangs limp from the sites that hold it and gives
 * under the ball. Without one it stays still and weighs nothing.
 *
 * @param net The corners in the part's own X and Y, the sizes and where it hangs.
 * @param place How the net hangs in the model, in terms of the net itself.
 */
export function declareNetPanel<Dimension extends string>(
  net: INet<Dimension>,
  place: Pick<Node<IAutoMovieModelConnection, Dimension>, "parent"> & {
    readonly child?: Omit<Node<IAutoMovieModelConnection["child"], Dimension>, "part">;
  },
): {
  readonly parts: Node<IAutoMovieModelElement, Dimension>[];
  readonly connections: Node<IAutoMovieModelConnection, Dimension>[];
} {
  const { id, color, corners, pitch, twine, mesh, held } = net;
  const stop: string = `${id}-stop`;
  return {
    parts: [
      {
        id,
        color,
        drawn: true,
        shape: squareNet<Dimension>({ corners, pitch, twine }),
      },
      {
        id: stop,
        color,
        opacity: 0,
        shape: { type: "extrusion", outer: corners, depth: twine },
        ...(mesh === undefined
          ? { density: 0 }
          : limpNet<Dimension>(mesh, { pitch, twine }, held, [id])),
      },
    ],
    connections: [id, stop].map((part) => ({
      parent: place.parent,
      child: { ...place.child, part },
    })),
  };
}

/** A flat side of a net. */
interface INet<Dimension extends string> {
  readonly id: string;
  readonly color: string;

  /** Its four corners, in order around it. */
  readonly corners: readonly IAutoMovieModelDeclaration.IBind<
    IAutoMovieVector2,
    Dimension
  >[];

  /** The width of a mesh and of its twine, metres. */
  readonly pitch: number;
  readonly twine: IAutoMovieModelDeclaration.IBind<number, Dimension>;

  /** What was measured of the net; absent, it hangs still. */
  readonly mesh: AutoMovieArchetypeFieldGoal.IMesh | undefined;

  /** Ids of the sites where it is tied. */
  readonly held: readonly string[];
}

type Node<Value, Dimension extends string> = IAutoMovieModelDeclaration.INode<
  Value,
  Dimension
>;
