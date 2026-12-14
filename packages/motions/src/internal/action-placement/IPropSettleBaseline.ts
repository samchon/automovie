import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

/** Placement-time snapshot of prop custody and carrying-person segments for settle skip. */
export interface IPropSettleBaseline {
  readonly staticOnly: boolean;
  readonly sharedCarryCounts: readonly number[];
  readonly interactors: readonly {
    readonly subject: string;
    readonly maxFrameTime: number;
    readonly maxStateTime: number;
    readonly segments: readonly {
      readonly segment: IAutoMovieMotionHumanSegment;
      readonly motion: IAutoMovieMotionHumanPrepared;
      readonly offset: number;
      readonly end: number;
    }[];
  }[];
  readonly people: readonly {
    readonly person: IAutoMovieMotionHumanSegment.IPerson;
    readonly maxTime: number;
    readonly layersLength: number;
    readonly segments: readonly {
      readonly segment: IAutoMovieMotionHumanSegment;
      readonly motion: IAutoMovieMotionHumanPrepared;
      readonly transition: IAutoMovieMotionHumanSegment["transition"];
      readonly offset: number;
      readonly end: number;
      readonly stopsLength: number;
    }[];
    readonly overlays: readonly {
      readonly overlay: IAutoMovieMotionHumanSegment.IOverlay;
      readonly motion: IAutoMovieMotionHumanPrepared;
      readonly offset: number;
      readonly end: number;
    }[];
    readonly holds: readonly {
      readonly prop: string;
      readonly side: AutoMovieHumanSide;
      readonly start: number;
      readonly end: number;
    }[];
  }[];
}
