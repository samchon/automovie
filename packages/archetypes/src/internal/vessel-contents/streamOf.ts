import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/**
 * What runs out of a vessel or an outlet and falls, by the channel `pouring`.
 *
 * The channel is a share of the greatest flow, 0 at rest. The stream leaves along `+Y` of
 * the anchor, which is fast to the vessel and turns with it. The channel `filling` of the
 * contents does not follow by itself: the author of the motion lowers it as it pours.
 *
 * @param from The stream's id and colour, where it leaves, its greatest flow in cubic
 *   metres each second, its speed there in metres per second, and how far it falls, metres.
 */
export function streamOf<D extends string>(from: {
  readonly id: string;
  readonly color: string;
  readonly at: Node<IAutoMovieModelConnection, D>["parent"];
  readonly flow: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly speed: number;
  readonly falls: number;
}): {
  readonly parts: readonly Node<IAutoMovieModelElement, D>[];
  readonly connections: readonly Node<IAutoMovieModelConnection, D>[];
  readonly outputs: NonNullable<IAutoMovieModelDeclaration<never, D>["outputs"]>;
  readonly channels: NonNullable<
    NonNullable<IAutoMovieModelDeclaration<never, D>["rig"]>["channels"]
  >;
} {
  const { id, color, at, flow, speed, falls } = from;
  return {
    // Its shape is a stand-in: only its place and its colour are read.
    parts: [
      {
        id,
        shape: { type: "cylinder", radius: 0.001, height: 0.001 },
        color,
        drawn: true,
      },
    ],
    connections: [{ parent: at, child: { part: id } }],
    outputs: [
      { channel: "pouring", factor: flow, to: { type: "stream", part: id, speed, falls } },
    ],
    channels: [
      { id: "pouring", unit: "share", range: { least: 0, most: 1 }, rest: 0 },
    ],
  };
}

type Node<Value, D extends string> = IAutoMovieModelDeclaration.INode<Value, D>;
