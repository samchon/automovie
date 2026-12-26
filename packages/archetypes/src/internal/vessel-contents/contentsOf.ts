import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

/**
 * What stands in a vessel as it is seen: the closed room that it fills when full, of
 * which the lower share (or depth above its lowest point) is drawn and stays level
 * while the vessel tilts.
 *
 * The channel `filling` adds to the resting share, from -1 to 1: at minus that share the
 * vessel is empty. The room is only drawn and never touched. With a density or resting
 * mass stated, what lies in it is borne by whoever carries the vessel, and its weight
 * follows the channel. The model's own mass stays that of the empty vessel.
 *
 * @param held The room's id, its shape and colour, where it stands, the share or depth
 *   that is full at rest, the greatest slope its surface keeps, degrees, level when
 *   absent, and either the density (kg/m3) or resting mass (kg) of what lies in it.
 */
export function contentsOf<D extends string>(
  held: {
    readonly id: string;
    readonly shape: Node<IAutoMovieModelElement, D>["shape"];
    readonly color: string;
    readonly on: Node<IAutoMovieModelConnection, D>["parent"];
    readonly repose?: number;
  } & (
    | {
        readonly share: IAutoMovieModelDeclaration.IBind<number, D>;
        readonly depth?: undefined;
      }
    | {
        readonly depth: IAutoMovieModelDeclaration.IBind<number, D>;
        readonly share?: undefined;
      }
  ) &
    (
      | {
          readonly density?: IAutoMovieModelDeclaration.IBind<number, D>;
          readonly mass?: undefined;
        }
      | {
          readonly mass: IAutoMovieModelDeclaration.IBind<number, D>;
          readonly density?: undefined;
        }
    ),
): {
  readonly parts: readonly Node<IAutoMovieModelElement, D>[];
  readonly connections: readonly Node<IAutoMovieModelConnection, D>[];
  readonly outputs: NonNullable<IAutoMovieModelDeclaration<never, D>["outputs"]>;
  readonly rig: NonNullable<IAutoMovieModelDeclaration<never, D>["rig"]>;
} {
  const { id, shape, color, on, repose } = held;
  const fill =
    held.depth !== undefined
      ? {
          type: "fill" as const,
          part: id,
          depth: held.depth,
          ...(repose === undefined ? {} : { repose }),
          ...(held.mass !== undefined
            ? { mass: held.mass }
            : held.density !== undefined
              ? { density: held.density }
              : {}),
        }
      : {
          type: "fill" as const,
          part: id,
          share: held.share,
          ...(repose === undefined ? {} : { repose }),
          ...(held.mass !== undefined
            ? { mass: held.mass }
            : held.density !== undefined
              ? { density: held.density }
              : {}),
        };
  return {
    parts: [{ id, shape, color, drawn: true }],
    connections: [{ parent: on, child: { part: id, align: { y: "min" } } }],
    outputs: [
      {
        channel: "filling",
        factor: 1,
        to: fill,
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
