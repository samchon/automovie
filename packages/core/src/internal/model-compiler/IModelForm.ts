import type {
  IAutoMovieGeometry,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import type { IModelCompilation } from "./IModelCompilation";
import type { IModelSolid } from "./IModelSolid";

/** A part's shape in its own frame, shared by every part of equal shape. */
export interface IModelForm {
  /** The convex solids, in the order the part publishes them. */
  readonly solids: readonly IModelSolid[];

  /** What a shape without solids draws. */
  readonly drawn: IAutoMovieGeometry | null;

  /** Compiles the surface stations are read on. */
  readonly surface: (() => IAutoMovieSweepSurface) | null;

  /**
   * Length from the first anchor of a straight bar to its second, metres, along
   * the bar's Y and centred on its origin. Absent on every other shape.
   */
  readonly run?: number;

  /** The nested model of an `assembly`. */
  readonly nested: IModelCompilation | null;
}
