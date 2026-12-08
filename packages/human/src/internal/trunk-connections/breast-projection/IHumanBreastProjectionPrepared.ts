import type { IAutoMovieLoftRelief } from "@automovie/interface";

/** Prepared baseline chest-wall foot, anchor height, and unit axial projection reliefs. */
export interface IHumanBreastProjectionPrepared {
  /** Breast path station of the chest wall's lowest loop point along the axis, mm. */
  readonly origin: number;
  /** Height over `origin` of the loop's first column anchor, mm. */
  readonly anchor: number;
  /** Bilateral trunk relief nets at unit projection delta (`lambda - 1 = 1`). */
  readonly nets: IAutoMovieLoftRelief[];
}
