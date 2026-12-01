/**
 * Identity of an immutable byte sequence, independent of its encoding.
 *
 * The publisher computes SHA-256 over exactly `bytes` bytes: compressed bytes
 * for an archive receipt, UTF-8 JSON bytes for a JSON receipt. Readers verify
 * both fields against acquired bytes before reuse; the receipt neither freezes
 * storage nor verifies it.
 */

export interface IAutoMovieByteDigest {
  /** SHA-256 of the exact artifact bytes, including compression when present. */
  sha256: string;

  /** Number of artifact bytes covered by sha256. */
  bytes: number;
}
