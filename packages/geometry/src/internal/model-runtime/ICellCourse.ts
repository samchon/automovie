import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";

/** One cell of a slender part and the straight course through it. */
export interface ICellCourse {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  /** Metres from one end to the other. */
  readonly length: number;
  /** The point at a way from the first end. */
  readonly at: (way: number) => IAutoMovieVector3;
  /** The part of the cell between two ways, square to the course as its ends are. */
  readonly cut: (near: number, far: number) => IModelForm;
}
