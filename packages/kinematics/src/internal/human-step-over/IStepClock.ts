import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanStep,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IStepClock {
  readonly entry: IAutoMovieRigidTransform;
  readonly exit: IAutoMovieRigidTransform;
  readonly times: IAutoMovieMotionHumanStep.IOverAt<string>;
  readonly lead: AutoMovieHumanSide;
  // Along the entered heading, relative to the standing root, in metres.
  readonly near: number;
  readonly far: number;
  readonly advance: number;
  readonly height: number;
  readonly clearance: number;
  // Absent when the phase sequence supplies all lengths independently.
  readonly anchors?: Readonly<Record<string, number>>;
  readonly seconds?: number;
}
