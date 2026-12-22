import type {
  AutoMovieHumanSide,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyTerms } from "../body-solve/IBodyTerms";
import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IArmTrack {
  /** The free hand has no prescribed path before it takes a stationary prop. */
  readonly pickup?: {
    opening: Reader.ISubject;
    closure: Reader.ISubject;
  };
  readonly carry?: { start: number; end: number; opening: IAutoMoviePose; closure: IAutoMoviePose; collar?: boolean };
  readonly freeArm?: IGoalTrack["freeArm"];
  readonly base?: IGoalTrack["base"];
  readonly follows?: AutoMovieHumanSide;
  readonly station?: string;
  readonly site?: "palm";
  /**
   * The spans, ends included, in which the hand is at its place. Elsewhere it only
   * passes near. Without a list it keeps its place throughout.
   */
  readonly kept?: readonly IAutoMovieMotionInterval[];
  collar?(instant: Reader.IInstant): { readonly flexion: number; readonly abduction: number } | undefined;
  bend?(instant: Reader.IInstant, owner: Reader.ISubject, grip: Frame): Frame["position"] | undefined;
  /** The terms on which the hand keeps its place, for the whole body to choose within. */
  terms?(instant: Reader.IInstant): IBodyTerms | null;
  readonly transport?: { readonly prop: string; readonly stop: number };
  readonly performer: string;
  readonly side: AutoMovieHumanSide;
  readonly action: string;
  readonly start: number;
  readonly end: number;
  // The desired world frame of the measured grip, before fitting the wrist.
  at(instant: Reader.IInstant, owner: Reader.ISubject): Frame | null;
}
