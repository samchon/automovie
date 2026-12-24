import type {
  AutoMovieSolverTermination,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePose,
  IAutoMovieSolverWitness,
} from "@automovie/interface";

export type SelectLiftGripResult =
  | {
    readonly status: "admitted";
    readonly handle: Frame;
    readonly poses: IAutoMoviePose[];
    readonly solvedSpins?: ReadonlyMap<object, number>;
    readonly swivelDeg?: number;
    readonly endSwivelDeg?: number;
  }
  | { readonly status: "missingEvidence"; readonly target: string; readonly reason: string }
  | {
    readonly status: "undecided";
    readonly termination?: AutoMovieSolverTermination;
    readonly witness?: IAutoMovieSolverWitness;
    readonly reason: string;
    readonly keyIndex: number;
    readonly keyTime: number;
    readonly positionErrorMetres: number;
    readonly romExcessDegrees: number;
    readonly triedCandidates: number;
  };
