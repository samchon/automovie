import { IAutoMovieVector3 } from "@automovie/interface";

/*
 * One subject's contribution to an event's sound source: where its members are
 * centered, how many there are, and how far they lie from that center.
 *
 * Variance is a modeled mean squared radius in square metres; group values use
 * a uniform-box approximation and combine by the parallel-axis identity.
 */
export interface ISoundMass {
  /*
   * Modeled centre in the shot's world metre frame; temporary subject records
   * may borrow it.
   */
  centroid: IAutoMovieVector3;

  /*
   * Equal-source member count supplied by the compiled subject.
   */
  count: number;

  /*
   * Modeled mean squared radius about centroid, in square metres.
   */
  variance: number;
}
