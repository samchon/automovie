import type { IAutoMovieDeliveryCrop } from "@automovie/interface";

/** Portable clock record with no source payloads or authored identifiers. */
export interface IGltfShot {
  /** Portable asset URI relative to the manifest. */
  readonly asset: string;
  /** Pointer to the active camera node, null if there is no camera. */
  readonly camera: string | null;
  /** Top-left window within the original projection, omitted for full-frame delivery. */
  readonly crop?: IAutoMovieDeliveryCrop;
  /** Untrimmed opening on the production frame clock. */
  readonly origin: number;
  /** Authored opening on the output clock, when supplied by the editor. */
  readonly outputStartSeconds?: number;
  /** First displayed frame. */
  readonly start: number;
  /** First excluded frame. */
  readonly end: number;
  /** Start frame relative to the entire requested interval. */
  readonly offset: number;
  /** Source-local time at the untrimmed opening. */
  readonly sourceStartSeconds: number;
  /** Source seconds per output second. */
  readonly rate: number;
  /** First displayed sample in output seconds since the original opening. */
  readonly begin: number;
  /** Last displayed sample, held for the final frame period. */
  readonly last: number;
  /** Frames in which a file of several shots shows this one, null for never. */
  readonly shown?: readonly [first: number, end: number] | null;
}
