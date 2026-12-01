import type { IAutoMovieByteDigest } from "../index";

/**
 * Location and exact-byte identity of one completed file publication.
 *
 * Paths keep the publishing host's spelling and resolution base; they are not
 * promised absolute. The publisher owns atomic creation; a receipt alone cannot
 * prevent replacement at the same path, so readers verify bytes before reuse.
 */

export interface IAutoMovieFileReceipt extends IAutoMovieByteDigest {
  /**
   * Published path in the caller's host namespace, resolved against that host's
   * base.
   */
  path: string;
}
