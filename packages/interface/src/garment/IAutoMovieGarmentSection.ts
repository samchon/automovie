import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Transverse skin arc lengths in metres, split at the wearer's sagittal and coronal planes.
 *
 * @todo Waits for the engine to place cloth around a closed curve that any
 *   wearer declares. Then that curve replaces the named parts here.
 */
export interface IAutoMovieGarmentSection {
  /** Anatomical centre defining the sagittal and coronal cuts. */
  readonly center: IAutoMovieVector3;
  readonly frontLeft: number;
  readonly frontRight: number;
  readonly backLeft: number;
  readonly backRight: number;
}
