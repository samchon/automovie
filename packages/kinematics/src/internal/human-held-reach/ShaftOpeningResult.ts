import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

export type ShaftOpeningResult =
  | {
    readonly status: "admitted";
    readonly minInclinationDeg: number;
    readonly maxInclinationDeg: number;
    readonly availableMetres: number;
    readonly depthMetres: number;
    readonly offsetAt: (inclinationDeg: number) => Frame;
    readonly rise: Frame["position"];
  }
  | {
    readonly status: "missingEvidence";
    readonly target: string;
    readonly reason: string;
  }
  | {
    readonly status: "infeasible";
    readonly target: string;
    readonly availableMetres: number;
    readonly depthMetres: number;
    readonly reason: string;
  };
