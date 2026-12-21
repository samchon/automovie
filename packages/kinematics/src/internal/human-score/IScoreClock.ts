import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

export interface IScoreClock {
  readonly start: number;
  readonly returnEnd?: number;
  readonly seconds: number;
  readonly anchors: Readonly<Record<string, number>>;
  readonly events: readonly Reader.IAnchor[];
  readonly prop: string;
  readonly contacts: readonly IScoreClock.IContact[];
}

export namespace IScoreClock {
  export interface IContact {
    readonly index: number;
    readonly side: AutoMovieHumanSide;
    readonly digit: IAutoMovieMotionHumanHand.DigitSurface;
    readonly site: string;
    readonly fret?: number;
    readonly fretSite?: string;
    readonly travel: number;
    readonly touch: number;
    readonly down: number;
    readonly lift: number;
    readonly rest: number;
    readonly drive?: boolean;
    readonly strum?: { readonly start: number; readonly end: number };
  }
}
