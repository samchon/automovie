import type { IAutoMovieCaptureVideoSource } from "./IAutoMovieCaptureVideoSource";

/**
 * Presentation ticks from the same stream and extraction that produced the
 * stills.
 */
export interface IAutoMovieCaptureVideoSourceDecoded {
  /** The extraction confirmed the stream and every requested frame clock. */
  readonly success: true;

  /** SHA-256 of the encoded input bytes, lowercase hexadecimal. */
  readonly fileSha256: string;

  /** Absolute stream index in the first FFmpeg input. */
  readonly streamIndex: number;

  /** Positive integer numerator and denominator, in seconds per tick. */
  readonly timeBase: readonly [number, number];

  /** Selected pictures in decoded order, before any resizing or stamping. */
  readonly frames: readonly IAutoMovieCaptureVideoSource.IFrame[];
}
