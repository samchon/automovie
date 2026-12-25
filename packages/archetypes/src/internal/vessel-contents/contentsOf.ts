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
 * vessel is empty. The room is only drawn and never touched. With a density stated, what
 * lies in it is borne by whoever carries the vessel, and its weight follows the channel. The
 * model's own mass stays that of the empty vessel.
 *
 * @param held The room's id, its shape and colour, where it stands, the share that is full
 *   at rest, the greatest slope its surface keeps, degrees, level when absent, and the
 *   density of what lies in it, kilograms per cubic metre.
 */
export function contentsOf<D extends string>(held: {
  readonly id: string;
  readonly shape: Node<IAutoMovieModelElement, D>["shape"];
  readonly color: string;
  readonly on: Node<IAutoMovieModelConnection, D>["parent"];
  readonly share: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly repose?: number;
  readonly density?: IAutoMovieModelDeclaration.IBind<number, D>;
}): {
  readonly parts: readonly Node<IAutoMovieModelElement, D>[];
  readonly connections: readonly Node<IAutoMovieModelConnection, D>[];
  readonly outputs: NonNullable<IAutoMovieModelDeclaration<never, D>["outputs"]>;
  readonly rig: NonNullable<IAutoMovieModelDeclaration<never, D>["rig"]>;
} {
  const { id, shape, color, on, share, repose, density } = held;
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
          ...(density === undefined ? {} : { density }),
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
