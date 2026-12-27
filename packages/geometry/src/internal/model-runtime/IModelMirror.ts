import type { IAutoMovieVector3 } from "@automovie/interface";

/** A plane of the model and the names that change places across it. */
export interface IModelMirror {
  readonly id: string;
  /** A point of the plane, metres. */
  readonly point: IAutoMovieVector3;
  /** Unit normal of the plane. */
  readonly normal: IAutoMovieVector3;
  /** The image of each part of one side. */
  readonly parts: ReadonlyMap<string, string>;
  /** The image of each joint, site and other name of the rig of one side. */
  readonly contacts: ReadonlyMap<string, string>;
}
