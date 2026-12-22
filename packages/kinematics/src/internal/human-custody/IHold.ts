import type {
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IArmTrack } from "./IArmTrack";
import type { IGripWindow } from "./IGripWindow";

export interface IHold {
  readonly index: number;
  readonly prop: string;
  readonly performer: string;
  readonly round?: boolean;
  requiredUntil: number;
  readonly grips: IGripWindow[];
  loads?: readonly { start: number; end: number; share: number }[];
  readonly paths: {
    readonly action: string;
    readonly start: number;
    readonly stop: number;
    /**
     * The spans, ends included, in which the prop is at a stated place. Elsewhere,
     * and once the path has stopped, the hand only carries it near.
     */
    readonly kept: readonly IAutoMovieMotionInterval[];
    /** What carries the prop until the path has stopped, where another hand still does. */
    readonly on?: IBodyMount;
    /** Where the elbow of the carrying arm is wanted, in the world. */
    bend?: IArmTrack["bend"];
    at(second: number, owner: Reader.ISubject): Frame;
  }[];
}
