import type { IAutoMovieVector3 } from "@automovie/interface";

/** A measured plane the centre of mass lies in. */
export interface IModelBalance {
  /** Ids of the parts and lines of one group. */
  readonly against: ReadonlySet<string>;

  /** Signed distance of a point from the plane, metres. */
  readonly distance: (point: IAutoMovieVector3) => number;

  /** Moment of the nested models' masses about the plane, kg m. */
  readonly moment: number;
}
