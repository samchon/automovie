import type { IAutoMovieModelAnchor } from "../model/declaration/IAutoMovieModelAnchor";

/** A rigid part origin or a named feature on that part. */
export interface IAutoMoviePerformancePart extends IAutoMovieModelAnchor.IPart {
  readonly type: "part";
  readonly performer: string;
}
