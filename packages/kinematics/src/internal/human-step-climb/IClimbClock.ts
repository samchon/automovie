import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IClimbClock {
  readonly entry: IAutoMovieRigidTransform;
  readonly exit: IAutoMovieRigidTransform;
  readonly end: string;
  readonly arrival: number;
  readonly seconds: number;
  readonly anchors: Readonly<Record<string, number>>;
  readonly events: readonly Reader.IAnchor[];
  readonly clearance: number;
  // Largest separation of the two standing stations along local +Z.
  readonly advance: number;
  readonly steps: readonly {
    readonly side: AutoMovieHumanSide;
    readonly leave: number;
    readonly touch: number;
    readonly nosing: number;
    readonly station: number;
    readonly height: number;
    readonly position: IAutoMovieVector3;
  }[];
}
