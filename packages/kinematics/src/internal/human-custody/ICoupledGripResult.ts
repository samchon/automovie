import type {
  AutoMovieSolverTermination,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePose,
  IAutoMovieSolverWitness,
} from "@automovie/interface";

export type ICoupledGripResult =
  | {
    readonly status: "admitted";
    readonly handle: Frame;
    readonly poses: IAutoMoviePose[];
    readonly solvedSpins?: ReadonlyMap<object, number>;
    readonly swivelDeg?: number;
    readonly endSwivelDeg?: number;
    readonly lmIterations: number;
  }
  | {
    readonly status: "missingEvidence";
    readonly target: string;
    readonly reason: string;
  }
  | {
    readonly status: "undecided";
    readonly termination: AutoMovieSolverTermination;
    readonly reason: string;
    readonly witness: IAutoMovieSolverWitness;
    readonly triedCandidates: number;
  };
