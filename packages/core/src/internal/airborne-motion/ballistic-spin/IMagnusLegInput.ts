import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISpinPlane } from "./ISpinPlane";

export interface IMagnusLegInput {
  readonly origin: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly gravity: IAutoMovieVector3;
  readonly liftRate: IAutoMovieVector3;
  readonly turnRate: number;
  readonly spinAt: (t: number) => IAutoMovieVector3;
  readonly halflife: number;
  readonly radius: number;
  readonly span: number;
  readonly planes: readonly ISpinPlane[];
}
