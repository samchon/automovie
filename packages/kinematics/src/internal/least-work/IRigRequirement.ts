import type { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFaults } from "./IFaults";
import type { IRequirement } from "./IRequirement";
import type { KeptPart } from "./KeptPart";
import type { prepareJoints } from "./prepareJoints";

/**
 * One thing that the rig of a body asks of every movement. It hangs on the staging and its seconds alone,
 * so all looks at them share it.
 */
export interface IRigRequirement extends Omit<IRequirement, "test"> {
  /** Test it on a movement over a part of its time, but for what stands from the last look. */
  readonly test: (
    look: IRigRequirement.ILook,
    interval: IAutoMovieMotionInterval,
    kept: KeptPart,
  ) => IFaults;
}
export namespace IRigRequirement {
  /** The movement of a body that is looked at. */
  export interface ILook {
    /** What is asked with it. */
    readonly props: AutoMovieKinematicsBaseChecking.IProps;

    /** Cuts its coordinates, once for everything that asks for the same ones. */
    readonly joints: ReturnType<typeof prepareJoints>;

    /** Its pieces in order of time. */
    readonly pieces: () => readonly IAutoMovieResolvedPieces[];

    /**
     * Per-look immutable table-crossing index owned by `findRequirements`, keyed by exact
     * `(leader, seconds, rows, width)` so least/most `rangeBy` checks never isolate the same
     * leader cubic twice and never mutate `IJointStretch`.
     */
    readonly tableBorders?: (
      leader: Float64Array,
      seconds: number,
      rows: Float64Array,
      width: number,
    ) => readonly AutoMovieGeometryExactPolynomialsOperations.IGridRoot[];
  }
}
