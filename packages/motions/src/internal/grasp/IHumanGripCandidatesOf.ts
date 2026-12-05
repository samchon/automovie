import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** What a grasp's candidates are drawn for. */
export interface IHumanGripCandidatesOf {
  /** The grasp target: its point, approach, wrapped axis and colliders, world. */
  target: IAutoMovieMotionHumanGrasp.ITarget;
  /** The hand. */
  side: AutoMovieHumanSide;
  /** The grip kind. */
  grip: AutoMovieGripKind;
  /** The affordance's symmetry about its wrapped axis. */
  symmetry: NonNullable<IAutoMovieAffordance["symmetry"]>;
  /** The digit angles each closure starts from; the rest hand when absent. */
  from?: IAutoMovieMotionHumanPosture["joints"];
  /**
   * The affordance's declared length, metres: a straight bar, whose two
   * ends are alike, so the hand may take it end for end. None for a part
   * with no length.
   */
  length?: number;
}
