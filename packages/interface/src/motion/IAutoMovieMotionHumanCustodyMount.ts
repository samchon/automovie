/** Mounted on another prop's socket, riding that prop's joints. */
export interface IAutoMovieMotionHumanCustodyMount {
  type: "mount";
  /** The entity owning the socket. */
  entity: string;
  /** The socket's site id. */
  site: string;
}
