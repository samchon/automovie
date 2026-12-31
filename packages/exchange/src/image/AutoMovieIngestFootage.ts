import type {
  IAutoMoviePpmImageDecodeOptions,
  IAutoMovieRgb8Image,
} from "@automovie/interface";

import { decodePpmFootageFrame } from "../internal/ppm/decodePpmFootageFrame";
import { openPpmFootage } from "../internal/ppm/openPpmFootage";
import type { IAutoMovieGltfInspection } from "../model/IAutoMovieGltfInspection";

/**
 * Decodes moving footage frames in memory for surface graphic playback (#8801).
 *
 * Pure browser-safe decoding over `Uint8Array` bytes; callers handle file and
 * network byte delivery. Multi-frame streams index headers once with zero pixel
 * reads so offscreen screens incur zero pixel decoding work.
 */
export namespace AutoMovieIngestFootage {
  /** Explicit per-frame and stream limits plus transfer convention for P6 footage. */
  export interface IPpmOptions extends IAutoMoviePpmImageDecodeOptions {
    /**
     * Optional positive safe-integer limit on frames indexed from one multi-image
     * P6 stream. Excess frames are omitted with a finding.
     */
    readonly maxFrames?: number;
  }

  /** Header dimensions and sample maximum of one indexed frame. */
  export interface IFrameHeader {
    readonly width: number;
    readonly height: number;
    readonly maximum: number;
  }

  /** One decoded top-down RGBA8 frame (`width * height * 4` bytes, alpha 255). */
  export interface IFrame {
    readonly width: number;
    readonly height: number;
    readonly rgba8: Uint8Array;
    readonly transfer: IAutoMovieRgb8Image["transfer"];
    /** Format faults or scaling applied to this frame. Absent when clean. */
    readonly findings?: readonly IAutoMovieGltfInspection.IFinding[];
  }

  /** Indexed multi-frame footage stream decoding individual frames on demand. */
  export interface IStream {
    readonly frameCount: number;
    readonly frames: readonly IFrameHeader[];
    /** Stream-level faults (trailing bad header or `maxFrames` cap). Absent when clean. */
    readonly findings?: readonly IAutoMovieGltfInspection.IFinding[];
    /**
     * Decode one frame by zero-based index into a fresh top-down RGBA8 buffer.
     * Returns `null` without throwing when `index` is out of range or non-integer.
     */
    decodeFrame(index: number): IFrame | null;
  }

  /**
   * Indexes a multi-image Netpbm P6 PPM stream in memory without reading or
   * allocating any pixel bytes until `decodeFrame(index)` is called.
   *
   * `bytes` is borrowed for the lifetime of the returned stream so indexing
   * performs zero copies; each `decodeFrame(index)` call returns a freshly
   * allocated caller-owned top-down RGBA8 buffer. Valid prefix frames before a
   * malformed trailing header or `maxFrames` limit are preserved alongside
   * `findings`.
   *
   * @throws On an unreadable first header or an invalid/exceeded budget.
   */
  export function openPpm(
    bytes: Uint8Array,
    options: IPpmOptions,
  ): IStream {
    return openPpmFootage(bytes, options);
  }

  /**
   * Decodes one Netpbm P6 PPM frame from in-memory bytes directly into a fresh
   * top-down RGBA8 buffer for single-frame image-sequence playback.
   *
   * @throws On an unreadable header or an invalid/exceeded budget.
   */
  export function decodePpmFrame(
    bytes: Uint8Array,
    options: IAutoMoviePpmImageDecodeOptions,
  ): IFrame {
    return decodePpmFootageFrame(bytes, options);
  }
}
