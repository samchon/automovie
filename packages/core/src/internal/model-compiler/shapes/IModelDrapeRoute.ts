import type { IModelInflatedPoint } from "./IModelInflatedPoint";

/** The way once round an outline from where a direction leaves it. */
export interface IModelDrapeRoute {
  /** Its points a distance outside the outline, with their run over it. */
  readonly points: readonly IModelInflatedPoint[];

  /** Whether it runs counterclockwise. */
  readonly counterclockwise: boolean;
}
