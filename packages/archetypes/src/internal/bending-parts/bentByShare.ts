import type {
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

/**
 * A springy part that a channel bends from its form at 0 to its greatest bend at 1:
 * an arch that widens over a head, a pin whose prongs part, a tuft that is pressed.
 *
 * @param bent The channel's name, the part, the direction in its own axes that it
 *   bends about, the greatest sag in metres or the stop of a carried point, the length that
 *   bends, where on the part that length starts, what is held, what goes along,
 *   whether it bends to the other side as well, down to a share of -1, and a part of the
 *   same shape that lies on it as a coat and bends alike.
 * @returns The bend and the rig with its channel, or nothing where no way is stated.
 */
export function bentByShare<D extends string>(bent: {
  readonly name: string;
  readonly part: string;
  readonly about: IAutoMovieModelBend["about"];
  readonly length: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly start?: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly held: NonNullable<IAutoMovieModelBend["held"]>;
  readonly carries?: readonly string[];
  readonly bothWays?: true;
  readonly coat?: string;
} & (
  | { readonly sag: number | undefined; readonly stop?: never }
  | { readonly sag?: never; readonly stop: IAutoMovieModelDeclaration.IBind<IAutoMovieModelJointTravel.IEnd, D> | undefined }
)): Pick<IAutoMovieModelDeclaration<never, D>, "bends" | "rig"> {
  const { name, part, about, sag, stop, length, start, held, carries, bothWays, coat } = bent;
  if (sag === undefined && stop === undefined) return {};
  const course: Omit<IAutoMovieModelDeclaration.INode<IAutoMovieModelBend, D>, "id" | "part"> = {
    ...(start === undefined ? {} : { start, length }),
    about,
    ...(stop === undefined ? { sag } : { stop }),
    longest: { operator: "/", left: length, right: 8 },
    halvings: HALVINGS,
    held,
    by: { coordinate: { of: name }, full: 1 },
  };
  return {
    bends: [
      {
        id: `${name}Bend`,
        part,
        ...course,
        ...(carries === undefined ? {} : { carries }),
      },
      ...(coat === undefined ? [] : [{ id: `${coat}Bend`, part: coat, ...course }]),
    ],
    rig: {
      channels: [
        {
          id: name,
          unit: "share",
          range: { least: bothWays === true ? -1 : 0, most: 1 },
          rest: 0,
        },
      ],
    },
  };
}

/** Authored fineness: eight links follow a curve of one bend. */
const HALVINGS: number = 3;
