import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** Transverse skin arc lengths in metres, split at the wearer's sagittal and coronal planes. */
export interface IAutoMovieGarmentSection {
  /** Anatomical centre defining the sagittal and coronal cuts. */
  readonly center: IAutoMovieVector3;
  readonly frontLeft: number;
  readonly frontRight: number;
  readonly backLeft: number;
  readonly backRight: number;
}
