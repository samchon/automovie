/** Place on a scalp, the same on every head. */
export interface IAutoMovieHumanScalpPoint {
  /**
   * Turn round the head from the middle of the face, degrees: 90 at the side,
   * 180 at the back. Positive is toward the wearer's right.
   *
   * @minimum -180
   * @maximum 180
   */
  bearing: number;

  /**
   * Height over the level of the eyes as an angle at the middle of the head,
   * degrees: 90 at the vertex.
   *
   * @minimum -90
   * @maximum 90
   */
  elevation: number;
}
