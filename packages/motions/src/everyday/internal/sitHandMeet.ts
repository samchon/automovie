import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

/*
 * The companion types of a hand's meeting with its thigh.
 */
export namespace sitHandMeet {
  /*
   * The sit's posture at a second since its start, its legs, root and trunk as
   * it lowers them; its arm goal on the side read is not read.
   */
  export type Posture = (t: number) => IAutoMovieMotionHumanPosture;

  /*
   * What a hand's meeting with its thigh is read from.
   */
  export interface IProps {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The displayed pose the sit is entered with, whose arm hangs.
     */
    entry: IAutoMoviePose;

    /*
     * The hand's side.
     */
    side: AutoMovieHumanSide;

    /*
     * The last second read, from the sit's start.
     */
    end: number;
  }
}
