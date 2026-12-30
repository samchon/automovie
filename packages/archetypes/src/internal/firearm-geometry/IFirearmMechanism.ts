import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/**
 * The declared parts, connections, joints, sites and ties of a mechanism that
 * several guns carry.
 *
 * @template Id The mechanism's joint and site ids.
 * @template Dimension The enclosing gun's dimension ids.
 */
export type IFirearmMechanism<
  Id extends string,
  Dimension extends string = string,
> = Required<
  Pick<
    IAutoMovieModelDeclaration<Id, Dimension>,
    "parts" | "connections" | "joints" | "sites"
  >
> &
  Pick<IAutoMovieModelDeclaration<Id, Dimension>, "fits" | "rig"> & {
    /** The ramrod pipes that also set the fore-end's place on a musket. */
    readonly pipes?: IAutoMovieModelDeclaration.IGroup<Dimension>;
  };
