/**
 * Mounted on another prop's socket, riding that prop's joints.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyMount {
  /** The variant's tag: `mount`. */
  type: "mount";
  /** The entity owning the socket. */
  entity: string;
  /** The socket's site id. */
  site: string;
}
