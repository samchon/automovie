import type { AutoMovieHumanLimb, AutoMovieHumanoidBone, IAutoMovieVector3 } from "@automovie/interface";

import type { IPostureKey } from "./IPostureKey";
import type { ISelfHold } from "./ISelfHold";
import type { ISupportWindows } from "./ISupportWindows";

/** What an action declares of a supported body, in the one form that the stance law reads. */
export interface IStanceScript {
  windows: ISupportWindows;

  /** The declared postures, ordered by time. */
  keys: readonly IPostureKey[];

  self?: readonly ISelfHold[];

  /** Points of the body, beside its bearings, that rest on the body itself. */
  touches?: readonly IStanceScript.ITouch[];

  /** Whether every posture is a rest and the way between two is the smoothest. */
  minimumJerk?: boolean;

  /** Whether the body may lose its balance. */
  free?: boolean;

  /** Limbs that another part of the action moves while they do not bear. */
  driven?: ReadonlySet<AutoMovieHumanLimb>;
}

/** Companion types of {@link IStanceScript}. */
export namespace IStanceScript {
  /** A point of one bone on a point of another. */
  export interface ITouch {
    bone: AutoMovieHumanoidBone;
    point: IAutoMovieVector3;
    on: AutoMovieHumanoidBone;
    place: IAutoMovieVector3;
    start: number;
    end: number;
  }
}
