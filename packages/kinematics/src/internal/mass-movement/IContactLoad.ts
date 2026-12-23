import type { IAutoMovieVector3 } from "@automovie/interface";

/** The force of one contact, newtons, metres and newton metres. */
export interface IContactLoad {
  /** On the bodies. */
  readonly force: IAutoMovieVector3;

  /** Where it acts. */
  readonly point: IAutoMovieVector3;

  /** About that point. */
  readonly moment: IAutoMovieVector3;
}
