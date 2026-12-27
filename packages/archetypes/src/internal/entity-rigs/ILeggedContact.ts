import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
} from "@automovie/interface";

/** A place by which an animal touches the world. */
export interface ILeggedContact<
  Dimension extends string,
> extends Pick<IAutoMovieModelRig.ISite, "optional"> {
  /** Id of its site. */
  readonly id: string;

  /** Id of the end that reaches with it. Absent, that of the site. */
  readonly end?: string;

  /** Where it is at rest, `+Y` out of the body. */
  readonly at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

  /**
   * The joints that place it, the one nearest to the root first. Empty, it is a site that
   * no end reaches with.
   */
  readonly chain: readonly string[];

  /** The joint that folds when the chain shortens. */
  readonly fold?: Omit<IAutoMovieModelRig.IFold, "type">;
}
