import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePhysicalShape,
  IAutoMoviePose,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";

export interface IArmTrack {
  /** The free hand has no prescribed path before it takes a stationary prop. */
  readonly pickup?: {
    opening: Reader.ISubject;
    closure: Reader.ISubject;
    fitted?: IAutoMoviePose;
    clearProp?: { readonly frame: Frame; readonly shapes: readonly IAutoMoviePhysicalShape[] };
  };
  readonly carry?: { start: number; end: number; opening: IAutoMoviePose; closure: IAutoMoviePose; collar?: boolean };
  readonly freeArm?: IGoalTrack["freeArm"];
  readonly base?: IGoalTrack["base"];
  readonly resolveFollow?: IGoalTrack["resolveFollow"];
  readonly follows?: AutoMovieHumanSide;
  readonly station?: string;
  readonly site?: "palm";
  collar?(
    instant: Reader.IInstant,
  ): { readonly flexion: number; readonly abduction: number } | undefined;
  bend?(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
    grip: Frame,
  ): Frame["position"] | undefined;
  readonly transport?: { readonly prop: string; readonly stop: number };
  readonly performer: string;
  readonly side: AutoMovieHumanSide;
  readonly action: string;
  readonly start: number;
  readonly end: number;
  // The desired world frame of the measured grip, before fitting the wrist.
  at(instant: Reader.IInstant, owner: Reader.ISubject): Frame | null;
}
