import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedLink,
  IAutoMovieRig,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

import type { IRigNames } from "./IRigNames";

/** The links and coordinates of a rig in their order, for whoever reads a name in it. */
export interface IRigLayout {
  /** The rig as it was declared. */
  readonly rig: IAutoMovieRig;

  /** The numbers of its named parts. */
  readonly names: IRigNames;

  /** Whether the joints make one tree. If not, the order is that of the rig and says nothing. */
  readonly whole: boolean;

  /** The links in their order. */
  readonly links: readonly IAutoMovieResolvedLink[];

  /** Place in that order of each declared link. */
  readonly places: readonly number[];

  /** The coordinates of the joints in the order of the links, then the channels. */
  readonly coordinates: readonly IAutoMovieResolvedCoordinate[];

  /** Their numbers by the joint or channel that they belong to. */
  readonly numbers: ReadonlyMap<string, readonly number[]>;

  /** What each of them may do, `null` for a channel. */
  readonly freedoms: readonly (IAutoMovieRigFreedom | null)[];
}
