import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigMass,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ILooseSpan } from "./ILooseSpan";
import type { ISection } from "./ISection";
import type { ITimeGroup } from "./ITimeGroup";

/** A motion in the order in which it is read. Nothing in it changes between two readings. */
export interface IPlayback {
  /** The motion. */
  readonly motion: IAutoMovieStagedMotion;

  /** Which bodies the answer holds, by the number of the body. */
  readonly asked: readonly boolean[];

  /** The moving curves of the computed bodies. */
  readonly groups: readonly ITimeGroup[];

  /** Per-section views of the same clocks and final cuts, when demand changes. */
  readonly active?: readonly Pick<IPlayback, "groups" | "terminals" | "firstTerminal">[];

  /** A held frame selects just the startup and held pieces during preparation. */
  readonly selectedPieces?: boolean;

  /** A continuation reads the evaluated local slots after playing its one moment. */
  readonly singleMoment?: boolean;

  /** No held component can override a cubic before this second. */
  readonly firstTerminal: number;

  /** Held components in cut order, including the rise of the last pass. */
  readonly terminals: readonly {
    readonly second: number;
    readonly slot: number;
    readonly width: number;
    readonly values: Float64Array;
  }[];

  /** Every value as it stands before a curve writes over it. */
  readonly still: Float64Array;

  /** Where the first component of each curve lies in the values, -1 for one that no computed body uses. */
  readonly curves: Int32Array;

  /**
   * Where the value of each coordinate lies in the values, for each computed body. That of
   * one which is not read is no number.
   */
  readonly coordinates: readonly (Int32Array | null)[];

  /**
   * What gives the coordinates that only follow and have no curve their values, by the number
   * of the body. `null` for a body where nobody reads one.
   */
  readonly wholes: readonly (AutoMovieGeometryRigPoseOperations.IWholeRig | null)[];

  /** What is computed of each computed body without velocities, by the number of the body. */
  readonly wantsPlain: readonly AutoMovieKinematicsTreeSweep.IWant[];

  /** What is computed of each computed body with velocities, by the number of the body. */
  readonly wantsRated: readonly AutoMovieKinematicsTreeSweep.IWant[];

  /** The mass of each link of each body that is weighed, and `null` for any other body. */
  readonly masses: readonly (readonly IAutoMovieRigMass[] | null)[];

  /** What had to be assumed. */
  readonly findings: readonly StagedFinding[];

  /** The blocks of each loose part of each asked body. */
  readonly loose: readonly (readonly (readonly ILooseSpan[])[])[];

  /** The second at which each section begins, rising. */
  readonly begins: Float64Array;

  /** The sections. */
  readonly sections: readonly ISection[];

  /**
   * Reentrant depth-indexed scratch stack for transient curve evaluation buffers.
   * No returned value ever aliases these arrays; nested calls take distinct slots.
   */
  readonly scratch: {
    depth: number;
    readonly values: Float64Array[];
    readonly rates: Float64Array[];
  };
}
