import type { IAutoMovieConstraintError } from "../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieBuildupState } from "./IAutoMovieBuildupState";

/**
 * The stages a film assembles a set through, and the stage at which each part
 * enters and leaves.
 *
 * Stages form a line in time order, not a graph; a plan with independent
 * branches is linearized by its producer, as `designLineageBuildup` does. A
 * part is present once stage `i` completes when it enters at or before `i` and
 * does not leave at or before `i`. Prepare the stage reader with
 * `compiler.film.buildup`.
 */
export interface IAutoMovieBuildup {
  /** Every stage, in the order the stages complete; ids are unique. */
  stages: IAutoMovieBuildup.IStage[];

  /** Every staged part. A drawn object no part names is not staged. */
  parts: IAutoMovieBuildup.IPart[];
}

/** Stages and staged parts of a build-up. */
export namespace IAutoMovieBuildup {
  /** An admitted build-up, read stage by stage. */
  export interface IPrepared {
    /** Completion indices of the admitted stages. */
    readonly positions: ReadonlyMap<string, number>;

    /** Resolve one stage using the prepared part intervals. */
    at(
      stage: string,
    ): IAutoMovieResult<IAutoMovieBuildupState, IAutoMovieConstraintError, null>;
  }

  /** One stage of a build-up. */
  export interface IStage {
    /** Stable stage identity, unique within the build-up. */
    id: string;

    /** Human label such as `foundation`, `frame`, `roof` or `props`. */
    label: string;
  }

  /** One staged part and the stages that bound its presence. */
  export interface IPart {
    /**
     * Identity path pattern of the part's drawn objects, read as an inspection
     * request's `parts` reads it.
     *
     * It matches an object's inspection path or its stable identity path, where
     * ids replace display names, so a named part still matches its id. A
     * pattern without `/` matches a name or id anywhere on the path; a match
     * also covers everything beneath it.
     */
    pattern: string;

    /**
     * Stage after which the part stands, or null when it stands before the
     * first stage.
     */
    enters: string | null;

    /**
     * Stage after which the part is gone, or null when it outlives the
     * build-up. When both ends are set, this stage comes strictly after
     * `enters`.
     */
    leaves: string | null;
  }
}
