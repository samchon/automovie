import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import type { IArmSwivelKey } from "./IArmSwivelKey";

export interface IArmSwivelConstraintProps {
  readonly rig: IRig;
  readonly row: Reader.IAction;
  readonly side: AutoMovieHumanSide;
  /** Decisive keys covering both contact ends and every stroke or goal extremum. */
  readonly keys: readonly IArmSwivelKey[];
  /** Declared explicit pole, if authored. When present, swivel has zero free DOF. */
  readonly explicitPole?: (
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ) => IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null>;
  /** Optional pole anchor for `phi = 0` while keeping swivel free to clear ROM/self-collision near an authored pole. */
  readonly poleAnchor?: (
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ) => IAutoMovieResult<Vector, IAutoMovieCompilerFinding, null>;
  /** Optional declared continuous coordinates (e.g. clavicle recourse or contact spin). */
  readonly extra?: {
    readonly seed: readonly number[];
    readonly project: (values: readonly number[]) => number[];
    readonly applyPose: (owner: Reader.ISubject, extra: readonly number[]) => {
      readonly pose: IAutoMoviePose;
      readonly bones: IAutoMovieResolvedBones;
    };
    /** Scale converting extra units into metres for secondary regularization (defaults to limb lever * deg2rad). */
    readonly scale?: number;
  };
  /** Whether to enforce arm-against-body self-collision clearance (defaults to true). */
  readonly checkSelfCollision?: boolean;
  /** Optional target bone for intentional self-body hand contact (excludes only hand/digits vs contactBone). */
  readonly contactBone?: string;
  /** Optional target bones for multi-stage intentional self-body hand contact. */
  readonly contactBones?: readonly string[];
}
