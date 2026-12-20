export interface IFeedTrack {
  /** The track's mask owner, `surface-graphic:<node>/<surface>`. */
  owner: string;

  /**
   * Texture allocations its keys' feed layers hold: each layer's target and,
   * under a film's optics, its response stage's targets.
   */
  targets: number;

  /** Bytes those targets hold. */
  bytes: number;

  /** Most feed layers one key shows, each one scene pass per frame. */
  passes: number;
}
