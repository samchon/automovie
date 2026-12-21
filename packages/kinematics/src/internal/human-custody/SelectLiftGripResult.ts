import type {
  IAutoMoviePose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

export type SelectLiftGripResult =
  | { readonly status: "admitted"; readonly handle: Frame; readonly poses: IAutoMoviePose[] }
  | { readonly status: "missingEvidence"; readonly target: string; readonly reason: string }
  | {
    readonly status: "undecided";
    readonly reason: string;
    readonly keyIndex: number;
    readonly keyTime: number;
    readonly positionErrorMetres: number;
    readonly romExcessDegrees: number;
    readonly triedCandidates: number;
  };
