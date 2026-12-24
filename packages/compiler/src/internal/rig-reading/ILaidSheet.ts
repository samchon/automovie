import type {
  IAutoMovieModelYieldSheet,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";

/** A part of a model that was laid out as a sheet, in the frame of the root. */
export interface ILaidSheet {
  /** Id of the part. */
  readonly part: string;

  /** Id of the loose part that it becomes. */
  readonly id: string;

  /** What the declaration states of it. */
  readonly give: IAutoMovieModelYieldSheet;

  /** Its plane. */
  readonly form: ISheetForm;

  /** Its points in that plane, `x` along the first thread and `z` across it. */
  readonly points: readonly IAutoMovieVector3[];

  /** Three point numbers for each triangle. */
  readonly triangles: Uint32Array;

  /** Kilograms. */
  readonly mass: number;

  /** Id of its material. */
  readonly material: string;
}
