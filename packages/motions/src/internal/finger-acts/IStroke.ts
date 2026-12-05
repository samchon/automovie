import type { AutoMovieMotionHumanFingerActs } from "../../handling/AutoMovieMotionHumanFingerActs";

/** The four named instants for one tap. */
export interface IStroke extends AutoMovieMotionHumanFingerActs.IThumbTap {
  approaching: string;
  landed: string;
  released: string;
  lifted: string;
}
