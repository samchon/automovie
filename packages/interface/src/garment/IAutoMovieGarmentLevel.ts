import type { IAutoMoviePerformanceReader } from "../motion/IAutoMoviePerformanceReader";
import type { IAutoMovieSurfaceDetail } from "../render/scene/IAutoMovieSurfaceDetail";
import type { IAutoMovieGarmentControl } from "./IAutoMovieGarmentControl";

/**
 * Everything that one performer wears, moved by one mesh size.
 *
 * `drift` is the largest `drift.maximum` of the certificates, and zero for the full cloth.
 */
export interface IAutoMovieGarmentLevel extends IAutoMovieSurfaceDetail.ILevel {
  /** What the level shows of each worn garment, by its prop. Empty for the full cloth. */
  readonly certificates: Readonly<Record<string, IAutoMovieGarmentControl.ICertificate>>;

  /**
   * Read the performance with the wearer's garments at this level and all else unchanged.
   *
   * The first call may solve the garments. Throws once the compiler request that the
   * level came from has expired.
   */
  readonly performance: () => IAutoMoviePerformanceReader;
}
export namespace IAutoMovieGarmentLevel {
  export interface IProps {
    /** A performance whose garments are solved in full. */
    readonly performance: IAutoMoviePerformanceReader.ISource;

    /** The performer who wears the garments. */
    readonly wearer: string;

    /** Largest metres between neighbouring vertices along the sewn outlines, one per coarser level. */
    readonly spacings: readonly number[];
  }
}
