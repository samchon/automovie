import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Where one blade stands before it varies. */
export interface IModelBladePlace {
  /** Its base, whose `+Y` is the axis, twig or normal it leans off. */
  readonly frame: IAutoMovieRigidTransform;

  /** Turn about that, degrees; at 0 it leans to the frame's `+Z`. */
  readonly turn: number;

  /** Angle off it, degrees. */
  readonly pitch: number;

  /** Factor on its length and width. */
  readonly size: number;
}
