/** Level cut round the head. Hair ends at it if it is long enough. */
export interface IAutoMovieHumanHairHem {
  /**
   * Level at the face under the vertex, as a share of the hair's length.
   *
   * @exclusiveMinimum 0
   */
  front: number;

  /**
   * Level at the nape under the vertex, as a share of the hair's length.
   *
   * @exclusiveMinimum 0
   */
  back: number;
}
