import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGripWindow } from "./IGripWindow";

export interface IHold {
  readonly index: number;
  readonly prop: string;
  readonly performer: string;
  requiredUntil: number;
  readonly grips: IGripWindow[];
  loads?: readonly { start: number; end: number; share: number }[];
  readonly paths: {
    readonly action: string;
    readonly start: number;
    readonly stop: number;
    bend?(instant: Reader.IInstant, owner: Reader.ISubject, grip: Frame): Frame["position"] | undefined;
    at(second: number, owner: Reader.ISubject): Frame;
  }[];
}
