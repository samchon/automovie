/** A path coordinate and its first two derivatives per local second. */
export interface IPathSample {
  readonly position: number;
  readonly velocity: number;
  readonly acceleration: number;
}
