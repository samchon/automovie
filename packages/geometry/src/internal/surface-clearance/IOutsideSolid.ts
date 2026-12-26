import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A convex solid of a link paired with its outside-distance query in the link's frame. */
export interface IOutsideSolid {
  readonly id: string;
  readonly distance: (point: IAutoMovieVector3) => number;
  readonly solid?: IAutoMovieRigSolid;
}
