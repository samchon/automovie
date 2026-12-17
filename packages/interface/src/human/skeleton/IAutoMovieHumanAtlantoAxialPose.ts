/** Atlanto-axial joint, C1 on C2, degrees (recalled, White and Panjabi 1990). */
export interface IAutoMovieHumanAtlantoAxialPose {
  /**
   * Head rotation, 40 each way; positive turns the face toward the person's
   * left.
   *
   * @minimum -40
   * @maximum 40
   */
  rotation?: number;
}
