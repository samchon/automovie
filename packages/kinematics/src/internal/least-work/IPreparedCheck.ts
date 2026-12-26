import type { IAutoMovieMotionInterval, IAutoMovieResolvedStatement, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { ITieGround } from "../stated-ties/ITieGround";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import type { IRigRequirement } from "./IRigRequirement";
import type { growOpenSet } from "./growOpenSet";

/** What is asked of every movement of one staging at one set of seconds. */
export interface IPreparedCheck extends Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads"> {
  /** What the rig of each body asks. */
  readonly rigs: readonly (readonly IPreparedCheck.IRig[])[];

  /** When each statement is asked, or `null` for one that does not happen. */
  readonly statements: readonly (IPreparedCheck.IStatement | null)[];

  /** Gives what holds each body in each phase, or why it is not known. It is read when somebody asks first. */
  readonly holders: () => IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]>;

  /** Gives what connects the unknowns of the staging. It is made when the first miss asks for it. */
  readonly graph: () => IPreparedCheck.IGraph;
}
export namespace IPreparedCheck {
  /** What connects the unknowns of a staging. */
  export interface IGraph {
    /** Number of the root of each body. */
    readonly roots: Int32Array;

    /** The couplings and statements between the unknowns. */
    readonly index: growOpenSet.IIndex;

    /** What the declarations decide, so that no correction moves it, or why it is not known. */
    readonly placed: IAutoMovieStagingResult<readonly IPlacedUnknown[]>;

    /** The relations that carry each root whole, by the number of the root. */
    readonly holders: ReadonlyMap<number, readonly IHolder[]>;
  }

  /** A relation that carries a root whole. */
  export interface IHolder {
    /** Its number. */
    readonly relation: number;

    /** Seconds in which it does. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** One thing that a rig asks. */
  export interface IRig {
    /** The name by which the next look finds its answer. */
    readonly name: string;

    /** What it asks. */
    readonly requirement: IRigRequirement;
  }

  /** What a statement brings along, whatever the movement is. */
  export interface IStatement {
    /** Seconds in which it holds. */
    readonly interval: IAutoMovieMotionInterval;

    /** Numbers of the bodies that it reads, rising. */
    readonly bodies: readonly number[];

    /** The moments whose state every second of it reads. */
    readonly kept: readonly IAutoMovieMotionInterval[];

    /** What its coupling reads. `null` for every other statement. */
    readonly ground: ITieGround | null;

    /** The statements with this one asked for its measure alone, where it wants how fast that changes. `null` for every other one. */
    readonly plain: readonly IAutoMovieResolvedStatement[] | null;
  }
}
