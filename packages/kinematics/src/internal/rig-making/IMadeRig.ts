import type { IAutoMovieRig, IAutoMovieRigMass, IAutoMovieStagingBody } from "@automovie/interface";

/**
 * A rig without the place in a file from which it is asked.
 *
 * One rig serves everyone who names its declaration, so it holds no place of theirs.
 */
export interface IMadeRig extends Omit<IAutoMovieRig, "location"> {
  /** Generated point site id to the published environment anchor path. */
  readonly publishedPoints?: Readonly<Record<string, string>>;

  /** Public environment frames and the exact sites carried by each collision shape. */
  readonly surfaces?: Readonly<Record<string, {
    readonly solid: string;
    readonly ground: string;
    readonly patch?: string;
  }>>;

  /** Intrinsic mass in each releasable placement's axes, independent of the fixed ground link. */
  readonly releases?: readonly { placement: IAutoMovieStagingBody.IPlacement; mass: IAutoMovieRigMass }[];

  /** For an environment, the placement of each solid of its ground link, or null for unplaced terrain. */
  readonly obstacles?: readonly (IAutoMovieStagingBody.IPlacement | null)[];

  /** For an environment with riding links, the placement of each solid on each link in `links` order. */
  readonly linkObstacles?: readonly (readonly (IAutoMovieStagingBody.IPlacement | null)[])[];
}
