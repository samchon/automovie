import type { IAutoMovieProductionVideoProfile } from "@automovie/interface";

import type { IAutoMovieHostDeliveryProbe } from "../../../delivery/IAutoMovieHostDeliveryProbe";
import type { IMp4Movie } from "./IMp4Movie";

/**
 * The two top-level boxes a delivery probe reads, as their payload bytes.
 */
export interface IMp4File {
  /**
   * The `ftyp` payload, or `undefined` when the file has none.
   */
  fileType: Buffer | undefined;

  /**
   * The `moov` payload, or `undefined` when the file has none.
   */
  movie: Buffer | undefined;

  /** Only a finished candidate can retain its parsed sample tables and presentation. */
  readonly readings?: {
    movie(): IMp4Movie;
    probe(
      srgb: Readonly<IAutoMovieProductionVideoProfile["color"]>,
    ): IAutoMovieHostDeliveryProbe;
  };
}
