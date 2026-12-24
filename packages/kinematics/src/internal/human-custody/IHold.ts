import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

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
    readonly carry?: IArmTrack["carry"];
    readonly collar?: IArmTrack["collar"];
    bend?(
      instant: Reader.IInstant,
      owner: Reader.ISubject,
      grip: Frame,
    ): Frame["position"] | undefined;
    at(second: number, owner: Reader.ISubject): Frame;
  }[];
}
