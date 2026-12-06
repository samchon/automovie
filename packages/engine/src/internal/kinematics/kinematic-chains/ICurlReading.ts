/** One trial reading of a chain from one of its joints onward, in metres. */
export interface ICurlReading {
  /** The least gap between those phalanges and the colliders. */
  gap: number;

  /** The farthest of their points from the joint. */
  reach: number;
}
