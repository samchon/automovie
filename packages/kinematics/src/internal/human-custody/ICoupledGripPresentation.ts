import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

export interface ICoupledGripPresentation {
  readonly actor: Reader.ISubject;
  /** Build the world wrist frame for a candidate prop-local attachment and roll gammaDeg. */
  readonly wristAt: (attachment: Frame, gammaDeg: number) => {
    readonly wrist: Frame;
    readonly contact: Vector;
  };
}
