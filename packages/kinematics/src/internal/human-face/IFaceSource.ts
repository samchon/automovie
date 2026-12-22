import type {
  IAutoMovieMotionFacialMixPolicy,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** What one performer's actions show on the face. No body law reads it. */
export interface IFaceSource {
  readonly performer: string;
  readonly mix?: IAutoMovieMotionFacialMixPolicy;
  readonly expressions: readonly IFaceSource.IExpression[];
}

export namespace IFaceSource {
  export interface IExpression {
    readonly row: Reader.IAction;

    /** The part's place among the parts of its action. */
    readonly index: number;
    readonly part: Extract<IHumanAction.Part, { type: "expression" }>;
  }
}
