import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

/** One declared touch of a hand on a partner, with its film seconds. */
export interface IPartnerHold {
  readonly row: Reader.IAction;
  readonly hold: Meeting.ILinkHold<string>;
  readonly partner: string;
  readonly side: AutoMovieHumanSide;
  /** The instants of the act that bound the touch. */
  readonly names: IPartnerHold.INames;
  /** The way to the touch begins. */
  readonly begin: number;
  readonly arrival: number;
  readonly departure: number;
  /** The way back is over. */
  readonly end: number;
}

/** Companion types of {@link IPartnerHold}. */
export namespace IPartnerHold {
  export interface INames {
    /** Absent when the way begins with the act. */
    readonly begin?: string;
    readonly arrival: string;
    /** Absent when the touch lasts past the act. */
    readonly departure?: string;
    readonly end?: string;
  }
}
