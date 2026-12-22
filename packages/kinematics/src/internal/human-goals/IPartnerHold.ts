import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

/** One declared touch of two linked performers, with its two surfaces and its film seconds. */
export interface IPartnerHold {
  readonly row: Reader.IAction;
  readonly hold: Meeting.ILinkHold<string>;
  readonly role: Meeting.ILink<string>["role"];
  readonly partner: string;
  /** The performer's surface. */
  readonly own: IPartnerHold.ISurface;
  /** The partner's surface under it. */
  readonly on: IPartnerHold.ISurface;
  readonly region: AutoMovieHumanoidRegion | undefined;
  /** The side of a touching hand, null for any other part. */
  readonly hand: AutoMovieHumanSide | null;
  /** The way to the touch begins. */
  readonly begin: number;
  readonly arrival: number;
  readonly departure: number;
  /** The way back is over. */
  readonly end: number;
}

/** Companion types of {@link IPartnerHold}. */
export namespace IPartnerHold {
  export interface ISurface {
    readonly bone: AutoMovieHumanoidBone;
    /** The surface in its bone, its outward normal along the vertical axis. */
    readonly frame: Frame;
  }
}
