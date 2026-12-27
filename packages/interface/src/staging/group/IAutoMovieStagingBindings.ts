import type { IAutoMovieEnvironmentCoupling } from "../../environment/declaration/IAutoMovieEnvironmentCoupling";
import type { IAutoMovieStagingCouplingMember } from "../coupling/IAutoMovieStagingCouplingMember";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";

/**
 * Couplings of a place to enforce in one group. Each joint is identified by its complete
 * placement path and its local name. The first matching member supplies its staging value.
 * An absent member drops only the couplings that need it, with a finding at each use.
 */
export interface IAutoMovieStagingBindings {
  /** When these couplings hold, within the group's lifetime. */
  readonly during: IAutoMovieStagingInterval;

  /** Prefix of each generated statement id, followed by its original zero-based ordinal. */
  readonly prefix: string;

  /** Couplings in declaration order. */
  readonly couplings: readonly IAutoMovieEnvironmentCoupling[];

  /** Correspondence between the joints of the place and their values in this staging. */
  readonly members: readonly IAutoMovieStagingBindings.IMember[];
}
export namespace IAutoMovieStagingBindings {
  /** One joint of a place and the staging coordinate or relation direction it denotes. */
  export interface IMember {
    /** The joint of the place. */
    readonly joint: IAutoMovieEnvironmentCoupling.IJoint;

    /** Its member in the staging. */
    readonly as: IAutoMovieStagingCouplingMember;
  }
}
