import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** One hand's stroke on one part of the separating zip. */
export interface IZipWork<Instant extends string> {
  fastener: IAutoMovieMotionHumanHand.ISeparatingZip<Instant>["pull"];
  hand: AutoMovieHumanSide;
  time: Instant;
  stop: Instant;
  travel: number;
}
