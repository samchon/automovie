import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { declareFitPair } from "../../internal/primitives/fit/declareFitPair";

/** Radial fits stated once for both sides of a join. */
export namespace AutoMovieArchetypeFit {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Radii in metres and a closed clearance interval of bore less pilot, in metres. */
  export interface IInput {
    readonly spec: string;
    readonly pilot: Measure;
    readonly bore: Measure;
    readonly clearance: readonly [Measure, Measure];
  }

  /** One side of a radial fit: its radius in metres and its role in the join. */
  export type IFit = IAutoMovieModelDeclaration.IBind<IAutoMoviePartPort.IFit, string>;

  /** Both sides of one radial fit. A part that owns one side takes that side. */
  export interface IPair {
    readonly pilot: IFit;
    readonly bore: IFit;
  }

  /** State both sides with one specification, one interval and opposite roles. */
  export function pair(input: IInput): IPair {
    return declareFitPair(input);
  }
}
