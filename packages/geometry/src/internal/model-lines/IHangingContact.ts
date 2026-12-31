import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILineStop } from "./ILineStop";

/** Fixed point of a free stretch and the support, if any, at that end. */
export interface IHangingContact {
  readonly point: IAutoMovieVector3;
  readonly body?: ILineStop.IRound;
  /** Direction from the tight contact into this stretch, fixing the great circle or helix. */
  readonly tangent?: IAutoMovieVector3;
}
