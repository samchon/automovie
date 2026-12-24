import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/**
 * What stands in a vessel as it is seen: the closed room that it fills when full, of
 * which the lower share is drawn and stays level while the vessel tilts.
 *
 * The channel `filling` adds to the stated share, from -1 to 1: at minus that share the
 * vessel is empty. The room is only drawn. A body that weighs the contents is another part.
 *
 * @param held The room's id, its shape and colour, where it stands, the share that is full
 *   at rest and the greatest slope its surface keeps, degrees, level when absent.
 */
export function contentsOf<D extends string>(held: {
  readonly id: string;
  readonly shape: Node<IAutoMovieModelElement, D>["shape"];
  readonly color: string;
  readonly on: Node<IAutoMovieModelConnection, D>["parent"];
  readonly share: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly repose?: number;
}): {
  readonly parts: readonly Node<IAutoMovieModelElement, D>[];
  readonly connections: readonly Node<IAutoMovieModelConnection, D>[];
  readonly outputs: NonNullable<IAutoMovieModelDeclaration<never, D>["outputs"]>;
  readonly rig: NonNullable<IAutoMovieModelDeclaration<never, D>["rig"]>;
} {
  const { id, shape, color, on, share, repose } = held;
  return {
    parts: [{ id, shape, color, drawn: true }],
    connections: [{ parent: on, child: { part: id, align: { y: "min" } } }],
    outputs: [
      {
        channel: "filling",
        factor: 1,
        to: {
          type: "fill",
          part: id,
          share,
          ...(repose === undefined ? {} : { repose }),
        },
      },
    ],
    rig: {
      channels: [
        { id: "filling", unit: "share", range: { least: -1, most: 1 }, rest: 0 },
      ],
    },
  };
}

type Node<Value, D extends string> = IAutoMovieModelDeclaration.INode<Value, D>;
