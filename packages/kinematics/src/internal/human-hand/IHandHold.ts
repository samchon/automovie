import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieJointPose,
} from "@automovie/interface";

/** The fingers of a hand from the way to a hold to the way back, in film seconds. */
export interface IHandHold {
  readonly side: AutoMovieHumanSide;
  /** When the fingers begin to open for it. Fingers that an author moves before it set out later. */
  from: number;
  readonly start: number;
  readonly end: number;
  /** When the fingers are back on what lies beneath. */
  readonly until: number;
  readonly open: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieJointPose>;
  readonly closed: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieJointPose>;
  /** The fingers as it lets go: closed, or as an author has moved them during the hold. */
  leaving: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieJointPose>;
  /** The hold that the hand comes from without a pause, null after a free way. */
  readonly after: IHandHold | null;
}
