import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IContact } from "./IContact";

/** A spherical button passes through a circular aperture on the right panel. */
export interface IButton extends IContact {
  readonly type: "button";
  readonly id: string;
  readonly close: boolean;
  /** End of the straight stroke of the button centre starting at grip. */
  readonly end: IAutoMovieVector3;
  /** Free aperture radius measured at this pose, in metres. */
  readonly aperture: number;
}
