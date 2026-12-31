import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { IMovementGround } from "../clearance-measuring/IMovementGround";
import type { IMovementPlan } from "../movement-plan/IMovementPlan";
import type { ITieGround } from "../stated-ties/ITieGround";
import type { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IRigRequirement } from "./IRigRequirement";
import type { prepareParts } from "./prepareParts";

/** What is asked of every movement of one staging at one set of seconds. */
export interface IPreparedCheck extends Pick<
  AutoMovieKinematicsBaseChecking.IProps,
  "staging" | "schedule" | "reads"
> {
  /** Keep the answers of entire connected groups that did not change. */
  readonly parts: ReturnType<typeof prepareParts>;

  /** What the rig of each body asks. */
  readonly rigs: readonly (readonly IPreparedCheck.IRig[])[];

  /** When each statement is asked, or `null` for one that does not happen. */
  readonly statements: readonly (IPreparedCheck.IStatement | null)[];

  /** Gives what holds each body in each phase, or why it is not known. It is read when somebody asks first. */
  readonly holders: () => IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]>;

  /** What the pairs have to keep, opened only when the staging asks for a distance. */
  readonly distances: () => IMovementGround;

  /** Weighs the links of each rig once, for all looks that share this preparation. */
  readonly weigh: ReturnType<typeof prepareWeights>;

  /** Gives what connects the unknowns of the staging. It is made when the first miss asks for it. */
  readonly graph: () => IPreparedCheck.IGraph;
}
export namespace IPreparedCheck {
  /** What connects the unknowns of a staging. */
  export type IGraph = IMovementPlan;

  /** One thing that a rig asks. */
  export interface IRig {
    /** The name by which the next look finds its answer. */
    readonly name: string;

    /** What it asks. */
    readonly requirement: IRigRequirement;

    /** Its test has no schedule of its own and can follow a changed interval. */
    readonly independentOfSchedule?: true;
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
