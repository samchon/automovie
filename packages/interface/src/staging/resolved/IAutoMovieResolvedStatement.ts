import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieStagingChoice } from "../choice/IAutoMovieStagingChoice";
import type { IAutoMovieStagingCycle } from "../cycle/IAutoMovieStagingCycle";
import type { IAutoMovieStagingGroup } from "../group/IAutoMovieStagingGroup";
import type { IAutoMovieStagingAddress } from "../report/IAutoMovieStagingAddress";
import type { AutoMovieStagingRank } from "../term/AutoMovieStagingRank";
import type { AutoMovieResolvedNumbers } from "./AutoMovieResolvedNumbers";
import type { IAutoMovieResolvedCoordinateUse } from "./IAutoMovieResolvedCoordinateUse";
import type { IAutoMovieResolvedFrame } from "./IAutoMovieResolvedFrame";
import type { IAutoMovieResolvedSet } from "./IAutoMovieResolvedSet";

/**
 * One occurrence of a statement with everything it names already found.
 *
 * Groups are opened, cycles unrolled and symmetries applied. The declared
 * statement keeps the numbers that need no lookup.
 */
export interface IAutoMovieResolvedStatement {
  /** The occurrence. */
  readonly address: IAutoMovieStagingAddress;

  /** Where the author wrote it. Absent for a declaration that states no position. */
  readonly location?: IAutoMovieCompilerLocation;

  /** The materials supplied the relation's friction, so their sliding law still applies. */
  readonly materialFriction?: true;

  /** The statement after its symmetries, with every number as a plain one. */
  readonly statement: AutoMovieResolvedNumbers<
    Exclude<
      IAutoMovieStagingStatement,
      IAutoMovieStagingGroup | IAutoMovieStagingCycle | IAutoMovieStagingChoice
    >
  >;

  /** Number of its first moment, -1 when it has none. */
  readonly from: number;

  /** Number of its last moment. For a single moment it equals `from`. */
  readonly to: number;

  /**
   * Numbers of the moments at which a group around it is called off. It ends at the
   * first of them that comes, and does not happen when that is no later than its
   * begin.
   */
  readonly cuts: Int32Array;

  /**
   * It goes on with the relation of the statement before it, after an exclusion. Absent
   * for every other statement.
   */
  readonly continues?: true;

  /** Every frame that it names, in the order of its fields. */
  readonly frames: readonly IAutoMovieResolvedFrame[];

  /** Every body that it names outside a frame, in the order of its fields. */
  readonly bodies: Int32Array;

  /** Every group of solids that it names, in the order of its fields. */
  readonly sets: readonly IAutoMovieResolvedSet[];

  /** Every other statement that it names, by number, in the order of its fields. */
  readonly statements: Int32Array;

  /** Every moment that it names, in the order of its fields. */
  readonly moments: Int32Array;

  /** Every coordinate that it names, in the order of its fields. */
  readonly coordinates: readonly IAutoMovieResolvedCoordinateUse[];

  /**
   * Its rank after the defaults, or `null` when it is no wish. A base and an addition
   * have none, and every wish counts before them.
   */
  readonly rank: AutoMovieStagingRank | null;

  /**
   * Where the second frame of two surfaces that meet comes to rest in the first one at
   * their begin, along `+X` and `+Z`, metres. `null` for one that does not rest.
   *
   * The compiler chooses it. A held `x` or `z` of surfaces is the slip since that begin and
   * no place, so the place stands here. Absent, none was chosen. Frames that meet hold their
   * place in the statement itself.
   */
  readonly rests?: readonly [x: number | null, z: number | null];
}
