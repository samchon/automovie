import type {
  IAutoMovieConstructionSource,
  IAutoMovieViewLoft,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanAnatomicalSource } from "./IHumanAnatomicalSource";

/**
 * One immutable construction publication before trimming. The producer
 * registers each chart occurrence against its exact declaration and part.
 * A new definition or placement must publish fresh occurrences.
 */
export interface IHumanAnatomicalCharts {
  readonly occurrences: ReadonlyMap<IHumanAnatomicalSource, {
    readonly declaration: IAutoMovieConstructionSource;
    readonly part: IAutoMovieViewPart;
    readonly loft: IAutoMovieViewLoft.IResult;
  }>;
  readonly sources: ReadonlyMap<string, IAutoMovieViewPart>;
  readonly lofts: ReadonlyMap<IAutoMovieViewPart, IAutoMovieViewLoft.IResult>;
}
