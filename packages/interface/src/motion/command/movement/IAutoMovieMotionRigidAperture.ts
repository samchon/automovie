/**
 * Read the named prop's mouth aperture.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidAperture {
  readonly type: "aperture";
  readonly prop: string;
}
