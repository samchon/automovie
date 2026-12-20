import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ITravelClock {
  readonly entry: IAutoMovieRigidTransform;
  readonly exit: IAutoMovieRigidTransform;
  readonly seconds: number;
  readonly period: number;
  readonly lift: number;
  /** Peak lift constrained by the measured unloaded ankle at trailing toe-off. */
  readonly delayedLift?: boolean;
  readonly advance: number;
  // World route stations, before applying the rig's individual ankle offsets.
  readonly footfalls: readonly {
    readonly leave: number;
    readonly time: number;
    readonly side: AutoMovieHumanSide;
    readonly point: IAutoMovieVector3;
  }[];
}
