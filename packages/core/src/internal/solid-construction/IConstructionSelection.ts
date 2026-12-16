import type { IAutoMovieConstructionSource, IAutoMovieSolidBody } from "@automovie/interface";

import type { IConstructionSourceSlot } from "./IConstructionSourceSlot";
import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";

/** A combined walk can capture the detached analytic body before drawing. */
export interface IConstructionSelection {
  readonly slots: ReadonlyMap<IAutoMovieConstructionSource, IConstructionSourceSlot>;
  readonly skin: boolean;
  readonly capture: boolean;
  readonly trace?: IConstructionVertexTrace;
  boundary: IAutoMovieSolidBody.IPublished | null;
}
